import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import * as agent from '../services/pythonAgentService.js';
import { applyCallUpdate, findCallForUpdate } from '../services/callUpdateService.js';
import { runCallSync, syncState } from '../services/callSyncService.js';

export const WEBHOOK_PATH = '/api/v1/integrations/python/call-events';
const MAX_SKEW_SEC = 300;

/**
 * Verifies X-Webhook-Signature = "sha256=" + HMAC_SHA256(secret, `${X-Webhook-Timestamp}.${raw body}`).
 * The timestamp is part of the signed text and must be within 5 minutes, which blocks replays.
 */
function verifySignature(req) {
  if (!env.python.webhookSecret) {
    throw new ApiError(503, 'Webhook is not configured (PYTHON_WEBHOOK_SECRET is not set).', { code: 'WEBHOOK_NOT_CONFIGURED' });
  }
  const timestamp = req.get('x-webhook-timestamp');
  const signature = req.get('x-webhook-signature') || '';
  if (!timestamp || !/^\d+$/.test(timestamp) || Math.abs(Date.now() / 1000 - Number(timestamp)) > MAX_SKEW_SEC) {
    throw new ApiError(401, 'Missing or expired webhook timestamp.', { code: 'BAD_TIMESTAMP' });
  }
  const expected = `sha256=${crypto.createHmac('sha256', env.python.webhookSecret).update(`${timestamp}.`).update(req.rawBody || Buffer.alloc(0)).digest('hex')}`;
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    throw new ApiError(401, 'Invalid webhook signature.', { code: 'BAD_SIGNATURE' });
  }
}

/**
 * POST /api/v1/integrations/python/call-events   (called by the Python service, not by browsers)
 * Body: one event object, or { events: [ ... ] }. See PYTHON_INTEGRATION.md for the fields.
 * Always answers 200 for well-signed requests (unknown calls are reported, not retried forever).
 */
export async function receiveCallEvents(req, res) {
  verifySignature(req);
  const events = Array.isArray(req.body?.events) ? req.body.events : [req.body];
  if (!events.length || events.length > 200) throw new ApiError(422, 'Send between 1 and 200 events.', { code: 'VALIDATION_ERROR' });

  const results = [];
  for (const event of events) {
    if (!event || typeof event !== 'object' || (!event.call_id && !event.external_call_ref) || !event.status) {
      results.push({ call_id: event?.call_id ?? null, result: 'ignored', reason: 'call_id/external_call_ref and status are required' });
      continue;
    }
    const call = await findCallForUpdate(event);
    if (!call) {
      results.push({ call_id: event.call_id ?? null, result: 'ignored', reason: 'unknown call' });
      continue;
    }
    const r = await applyCallUpdate(call, event, 'webhook');
    results.push({ call_id: event.call_id ?? String(call._id), result: r.changed ? 'updated' : 'ignored', ...(r.ignored && { reason: r.ignored }), status: r.status });
  }
  sendSuccess(res, { message: 'Received', data: { results } });
}

// GET /api/v1/integrations/status?refresh=true   (admin) – what the Python service supports right now.
export async function integrationStatus(req, res) {
  const fresh = req.query.refresh === 'true';
  if (fresh) agent.clearCapabilityCache();
  const [health, capabilities] = await Promise.all([agent.checkHealth(), agent.getCapabilities({ fresh })]);
  sendSuccess(res, {
    data: {
      configured: health.configured,
      reachable: health.reachable,
      healthStatus: health.status ?? null,
      message: health.message ?? null,
      apiKeyConfigured: Boolean(env.python.apiKey),
      capabilities: Object.entries(agent.CAPABILITY_LABELS).map(([key, label]) => ({
        key,
        label,
        available: Boolean(capabilities[key]),
        endpoint: agent.PYTHON_ENDPOINTS[{ bulkCalls: 'bulkCalls', callStatus: 'callStatus', recordings: 'recording', knowledge: 'knowledgeItem', chat: 'chatStart' }[key]],
      })),
      capabilitiesKnown: capabilities.known,
      capabilitiesReason: capabilities.reason ?? null,
      webhook: { secretConfigured: Boolean(env.python.webhookSecret), path: WEBHOOK_PATH },
      sync: { ...syncState, intervalSec: env.callSync.intervalSec, staleHours: env.callSync.staleHours },
    },
  });
}

// POST /api/v1/integrations/sync   (admin) – run the status sync now.
export async function runSyncNow(_req, res) {
  const result = await runCallSync();
  sendSuccess(res, { message: 'Status sync finished.', data: { result, lastRunAt: syncState.lastRunAt } });
}
