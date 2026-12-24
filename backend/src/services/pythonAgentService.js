// The ONLY module that talks to the existing Python AI voice service.
// Credentials stay here (backend env) and are never sent to the browser.
//
// What the Python repo provides today (primemedisys/Orthopedic-AI-Voice-Assistant @ ebcddc0):
//   GET /health, POST /chat/start|message|end, telephony webhooks under /voice/*.
// The outbound-call, call-status, recording and knowledge endpoints below follow the contract in
// backend/PYTHON_INTEGRATION.md. Capabilities are detected from the service's own /openapi.json,
// so each feature switches on automatically once the Python team adds its endpoint – and until
// then Express reports exactly what is missing instead of pretending it worked.
import axios from 'axios';
import { env } from '../config/env.js';

export const PYTHON_ENDPOINTS = {
  health: '/health',
  openapi: '/openapi.json',
  bulkCalls: '/api/v1/calls/outbound/bulk',
  callStatus: '/api/v1/calls/{call_id}',
  recording: '/api/v1/calls/{call_id}/recording',
  knowledgeItem: '/api/v1/knowledge/{external_id}',
  chatStart: '/chat/start',
};

// capability → [OpenAPI path, HTTP method]
const CAPABILITY_PATHS = {
  bulkCalls: [PYTHON_ENDPOINTS.bulkCalls, 'post'],
  callStatus: [PYTHON_ENDPOINTS.callStatus, 'get'],
  recordings: [PYTHON_ENDPOINTS.recording, 'get'],
  knowledge: [PYTHON_ENDPOINTS.knowledgeItem, 'put'],
  chat: [PYTHON_ENDPOINTS.chatStart, 'post'],
};

export const CAPABILITY_LABELS = {
  bulkCalls: 'Outbound / bulk calling',
  callStatus: 'Call status, transcript and summary',
  recordings: 'Call recordings',
  knowledge: 'AI knowledge updates',
  chat: 'Text conversation (chat)',
};

export class AgentError extends Error {
  constructor(message, { status = 502, code = 'AI_SERVICE_ERROR' } = {}) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const isConfigured = () => Boolean(env.python.url);

const client = () =>
  axios.create({
    baseURL: env.python.url,
    timeout: env.python.timeoutMs,
    headers: {
      'Content-Type': 'application/json',
      ...(env.python.apiKey && { 'X-API-Key': env.python.apiKey }),
    },
  });

const fill = (path, params) => path.replace(/\{(\w+)\}/g, (_, k) => encodeURIComponent(params[k]));

// Turns any axios failure into a short, accurate explanation for staff.
function toAgentError(err) {
  if (err instanceof AgentError) return err;
  const status = err.response?.status;
  if (!err.response) {
    return new AgentError('The AI calling service could not be reached. Please check that it is running.', {
      status: 503,
      code: 'AI_SERVICE_UNREACHABLE',
    });
  }
  if (status === 404 || status === 405) {
    return new AgentError('The AI service does not support this feature yet (endpoint not available).', {
      status: 501,
      code: 'AI_ENDPOINT_MISSING',
    });
  }
  if (status === 401 || status === 403) {
    return new AgentError('The AI service rejected the API key. Check PYTHON_AGENT_API_KEY.', { status: 502, code: 'AI_AUTH_FAILED' });
  }
  const detail = err.response.data?.detail || err.response.data?.message;
  return new AgentError(`The AI service returned an error (${status})${typeof detail === 'string' ? `: ${detail}` : '.'}`);
}

function requireConfigured() {
  if (!isConfigured()) {
    throw new AgentError('The AI calling service is not connected yet (PYTHON_AGENT_URL is not set).', {
      status: 503,
      code: 'AI_SERVICE_NOT_CONFIGURED',
    });
  }
}

// The Python service wraps responses as { status, message, data }.
const unwrap = (res) => res.data?.data ?? res.data;

/** Connection check used by the dashboard to show whether AI calling is available. */
export async function checkHealth() {
  if (!isConfigured()) return { configured: false, reachable: false, message: 'PYTHON_AGENT_URL is not set.' };
  try {
    const res = await client().get(PYTHON_ENDPOINTS.health, { timeout: 4000 });
    return { configured: true, reachable: true, status: res.status, details: res.data };
  } catch (err) {
    return {
      configured: true,
      reachable: Boolean(err.response),
      status: err.response?.status ?? null,
      message: toAgentError(err).message,
    };
  }
}

// ── Capability detection (from FastAPI's /openapi.json, cached for 5 minutes) ──
let capabilityCache = { at: 0, value: null };
const CAPABILITY_TTL_MS = 5 * 60 * 1000;

export async function getCapabilities({ fresh = false } = {}) {
  const none = Object.fromEntries(Object.keys(CAPABILITY_PATHS).map((k) => [k, false]));
  if (!isConfigured()) return { known: false, reason: 'not_configured', ...none };
  if (!fresh && capabilityCache.value && Date.now() - capabilityCache.at < CAPABILITY_TTL_MS) return capabilityCache.value;

  let value;
  try {
    const spec = (await client().get(PYTHON_ENDPOINTS.openapi, { timeout: 5000 })).data;
    const paths = spec?.paths || {};
    value = {
      known: true,
      ...Object.fromEntries(Object.entries(CAPABILITY_PATHS).map(([cap, [path, method]]) => [cap, Boolean(paths[path]?.[method])])),
    };
  } catch (err) {
    value = { known: false, reason: err.response ? 'no_openapi' : 'unreachable', ...none };
  }
  capabilityCache = { at: Date.now(), value };
  return value;
}

export const clearCapabilityCache = () => (capabilityCache = { at: 0, value: null });

async function assertCapability(cap) {
  requireConfigured();
  const caps = await getCapabilities();
  // If the spec could not be read we still try the call – the request itself gives the real answer.
  if (caps.known && !caps[cap]) {
    throw new AgentError(`The AI service does not support ${CAPABILITY_LABELS[cap].toLowerCase()} yet (endpoint not available).`, {
      status: 501,
      code: 'AI_ENDPOINT_MISSING',
    });
  }
}

/**
 * Asks the Python service to place outbound calls.
 * Expected response: { batch_id, accepted: [{ external_patient_id, call_id }], rejected: [{ external_patient_id, reason }] }
 * Anything else is treated as a failure, never as success.
 */
export async function startBulkCalls(payload) {
  await assertCapability('bulkCalls');
  let res;
  try {
    res = await client().post(PYTHON_ENDPOINTS.bulkCalls, payload);
  } catch (err) {
    throw toAgentError(err);
  }
  const body = unwrap(res);
  if (!body || !Array.isArray(body.accepted)) {
    throw new AgentError('The AI service sent an unexpected response, so the calls were not confirmed.', { code: 'AI_BAD_RESPONSE' });
  }
  return {
    accepted: body.accepted.filter((a) => a?.external_patient_id && a?.call_id),
    rejected: Array.isArray(body.rejected) ? body.rejected : [],
  };
}

/** Current state of one call (status, timing, summary, transcript). */
export async function getCall(callId) {
  await assertCapability('callStatus');
  try {
    const body = unwrap(await client().get(fill(PYTHON_ENDPOINTS.callStatus, { call_id: callId })));
    if (!body || typeof body.status !== 'string') {
      throw new AgentError('The AI service sent an unexpected call status response.', { code: 'AI_BAD_RESPONSE' });
    }
    return body;
  } catch (err) {
    throw toAgentError(err);
  }
}

/** Creates or updates one knowledge entry. Expected response: { external_id, status: "accepted" | "synced" }. */
export async function upsertKnowledge(item) {
  await assertCapability('knowledge');
  try {
    const body = unwrap(
      await client().put(fill(PYTHON_ENDPOINTS.knowledgeItem, { external_id: String(item._id) }), {
        topic: item.topic,
        category: item.category || null,
        question: item.question,
        answer: item.answer,
        updated_at: item.updatedAt,
      })
    );
    if (!body || !['accepted', 'synced'].includes(body.status)) {
      throw new AgentError('The AI service did not confirm the knowledge update.', { code: 'AI_BAD_RESPONSE' });
    }
    return { ref: String(body.external_id || item._id), status: body.status };
  } catch (err) {
    throw toAgentError(err);
  }
}

// ── Text conversation (existing Python endpoints: /chat/start, /chat/message, /chat/end) ──

const chatError = (err) => {
  // FastAPI HTTPException → { detail: "❌ ..." }; strip the emoji the Python service adds.
  const e = toAgentError(err);
  const detail = err.response?.data?.detail;
  if (typeof detail === 'string' && err.response?.status && err.response.status < 500) {
    e.message = `AI service: ${detail.replace(/^[^\p{L}\p{N}]+/u, '')}`;
  }
  return e;
};

/** Starts a conversation. Returns { callId, reply } – the assistant's greeting. */
export async function chatStart(phone) {
  await assertCapability('chat');
  try {
    const body = unwrap(await client().post(PYTHON_ENDPOINTS.chatStart, { phone }));
    if (!body?.call_id || typeof body.reply !== 'string') throw new AgentError('The AI service sent an unexpected response.', { code: 'AI_BAD_RESPONSE' });
    return { callId: body.call_id, reply: body.reply };
  } catch (err) {
    throw chatError(err);
  }
}

/** Sends one caller message. Returns { reply, urgency, verified, action }. */
export async function chatMessage(callId, phone, text) {
  await assertCapability('chat');
  try {
    const body = unwrap(await client().post('/chat/message', { call_id: callId, phone, text }, { timeout: Math.max(env.python.timeoutMs, 45000) }));
    if (!body || typeof body.reply !== 'string') throw new AgentError('The AI service sent an unexpected response.', { code: 'AI_BAD_RESPONSE' });
    return { reply: body.reply, urgency: body.urgency ?? null, verified: body.verified ?? null, action: body.action ?? null };
  } catch (err) {
    throw chatError(err);
  }
}

/** Ends a conversation. Returns the summary the AI service saved (or null). */
export async function chatEnd(callId) {
  await assertCapability('chat');
  try {
    const body = unwrap(await client().post('/chat/end', { call_id: callId }, { timeout: Math.max(env.python.timeoutMs, 45000) }));
    const s = body?.summary;
    return typeof s === 'string' ? s : s?.summary || null;
  } catch (err) {
    throw chatError(err);
  }
}

// ── Recordings ──

/**
 * Opens the recording audio stream from the Python service.
 * Returns the axios response (status 200/206, headers, data stream). The Range header is forwarded so seeking works.
 */
export async function openRecording(callId, range) {
  await assertCapability('recordings');
  try {
    return await client().get(fill(PYTHON_ENDPOINTS.recording, { call_id: callId }), {
      responseType: 'stream',
      timeout: 60000,
      headers: range ? { Range: range } : {},
      validateStatus: (s) => s === 200 || s === 206,
    });
  } catch (err) {
    if (err.response?.status === 404) throw new AgentError('The AI service has no recording for this call.', { status: 404, code: 'NO_RECORDING' });
    throw toAgentError(err);
  }
}

export async function deleteKnowledge(externalId) {
  await assertCapability('knowledge');
  try {
    await client().delete(fill(PYTHON_ENDPOINTS.knowledgeItem, { external_id: externalId }));
  } catch (err) {
    // Already gone on the Python side is fine.
    if (err.response?.status === 404) return;
    throw toAgentError(err);
  }
}
