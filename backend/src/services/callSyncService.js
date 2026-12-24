// Fallback status sync: asks the Python service about active calls on a timer.
// The webhook (integrationController) is the primary channel; this covers missed webhooks.
// Runs only when the Python service is configured AND exposes the call-status endpoint.
import Call from '../models/Call.js';
import Patient from '../models/Patient.js';
import { env } from '../config/env.js';
import * as agent from './pythonAgentService.js';
import { applyCallUpdate } from './callUpdateService.js';

export const syncState = { lastRunAt: null, lastResult: null, lastError: null, running: false, enabled: false };

/** Calls that never hear back are released so the patient can be called again – with the real reason. */
async function releaseStaleCalls() {
  const cutoff = new Date(Date.now() - env.callSync.staleHours * 60 * 60 * 1000);
  const stale = await Call.find({ activeLock: true, createdAt: { $lt: cutoff } }).select('_id patient');
  if (!stale.length) return 0;
  await Call.updateMany(
    { _id: { $in: stale.map((c) => c._id) } },
    { $set: { status: 'failed', failureReason: `No status update received from the AI service within ${env.callSync.staleHours} hours` }, $unset: { activeLock: 1 } }
  );
  await Patient.updateMany({ _id: { $in: stale.map((c) => c.patient) }, lastCallStatus: { $in: ['queued', 'processing'] } }, { lastCallStatus: 'failed' });
  return stale.length;
}

export async function runCallSync() {
  if (syncState.running) return syncState.lastResult;
  syncState.running = true;
  const result = { checked: 0, updated: 0, released: 0, skipped: null };
  try {
    result.released = await releaseStaleCalls();

    if (!agent.isConfigured()) {
      result.skipped = 'AI service not configured';
    } else {
      const caps = await agent.getCapabilities();
      if (caps.known && !caps.callStatus) {
        result.skipped = 'AI service has no call-status endpoint';
      } else {
        const active = await Call.find({ activeLock: true, pythonCallId: { $exists: true } }).limit(200);
        for (const call of active) {
          result.checked++;
          try {
            const remote = await agent.getCall(call.pythonCallId);
            const r = await applyCallUpdate(call, { ...remote, call_id: call.pythonCallId }, 'polling');
            if (r.changed) result.updated++;
          } catch (err) {
            if (err.code === 'AI_ENDPOINT_MISSING' || err.code === 'AI_SERVICE_UNREACHABLE') {
              result.skipped = err.message;
              break; // no point trying the rest this round
            }
          }
        }
      }
    }
    syncState.lastError = null;
  } catch (err) {
    syncState.lastError = err.message;
    console.error('Call sync failed:', err.message);
  } finally {
    syncState.running = false;
    syncState.lastRunAt = new Date();
    syncState.lastResult = result;
  }
  return result;
}

let timer = null;
export function startCallSync() {
  if (timer || env.callSync.intervalSec <= 0) return;
  syncState.enabled = true;
  timer = setInterval(runCallSync, env.callSync.intervalSec * 1000);
  timer.unref();
  console.log(`Call status sync every ${env.callSync.intervalSec}s (stale after ${env.callSync.staleHours}h).`);
}

export function stopCallSync() {
  clearInterval(timer);
  timer = null;
}
