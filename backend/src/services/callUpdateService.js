// Applies a call update reported by the Python AI service (webhook, polling or manual refresh).
// Only values the Python service actually sends are stored – nothing is inferred or invented.
import Call from '../models/Call.js';
import Patient from '../models/Patient.js';
import FollowUp from '../models/FollowUp.js';
import { syncNextFollowUp } from './followUpService.js';

// Python status → our status
const STATUS_MAP = {
  queued: 'queued',
  initiated: 'queued',
  ringing: 'processing',
  in_progress: 'processing',
  'in-progress': 'processing',
  completed: 'completed',
  failed: 'failed',
  no_answer: 'no_answer',
  'no-answer': 'no_answer',
  busy: 'no_answer',
  cancelled: 'cancelled',
  canceled: 'cancelled',
};
export const FINAL_STATUSES = ['completed', 'failed', 'no_answer', 'cancelled'];

const text = (v, max) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined);
const date = (v) => {
  if (!v) return undefined;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

function cleanTranscript(list) {
  if (!Array.isArray(list)) return undefined;
  return list
    .slice(0, 500)
    .map((t) => ({ role: text(t?.role, 20) || 'unknown', text: text(t?.text, 4000), at: date(t?.at) }))
    .filter((t) => t.text);
}

/**
 * Finds the call referenced by the update (Python call id, or our id echoed back as external_call_ref).
 * Returns null when it is not one of ours.
 */
export async function findCallForUpdate(payload) {
  if (payload.call_id) {
    const byPython = await Call.findOne({ pythonCallId: String(payload.call_id) });
    if (byPython) return byPython;
  }
  if (payload.external_call_ref && /^[a-f\d]{24}$/i.test(payload.external_call_ref)) {
    return Call.findById(payload.external_call_ref);
  }
  return null;
}

/**
 * Updates a call from a Python payload. Returns { changed, status, ignored? }.
 * A call that has already reached a final status is never moved back to queued/processing.
 */
export async function applyCallUpdate(call, payload, source) {
  const status = STATUS_MAP[String(payload.status || '').toLowerCase()];
  if (!status) return { changed: false, ignored: `unknown status "${payload.status}"` };

  const wasFinal = FINAL_STATUSES.includes(call.status);
  if (wasFinal && !FINAL_STATUSES.includes(status)) {
    return { changed: false, ignored: 'call already finished' };
  }

  const update = {
    status,
    lastSyncedAt: new Date(),
    ...(payload.call_id && !call.pythonCallId && { pythonCallId: String(payload.call_id) }),
    ...(date(payload.started_at) && { startedAt: date(payload.started_at) }),
    ...(date(payload.ended_at) && { endedAt: date(payload.ended_at) }),
    ...(Number.isFinite(Number(payload.duration_s)) && payload.duration_s !== null && { durationSec: Math.max(0, Math.round(Number(payload.duration_s))) }),
    ...(text(payload.urgency, 20) && { urgency: text(payload.urgency, 20) }),
    ...(text(payload.outcome, 500) && { outcome: text(payload.outcome, 500) }),
    ...(text(payload.summary, 5000) && { summary: text(payload.summary, 5000) }),
    ...(text(payload.follow_up_recommendation, 1000) && { followUpRecommendation: text(payload.follow_up_recommendation, 1000) }),
    ...(text(payload.failure_reason, 500) && { failureReason: `AI service: ${text(payload.failure_reason, 500)}` }),
  };
  const transcript = cleanTranscript(payload.transcript);
  if (transcript?.length) update.transcript = transcript;
  if (typeof payload.recording_available === 'boolean') {
    update['recording.available'] = payload.recording_available;
    if (payload.recording_available) update['recording.ref'] = String(payload.call_id || call.pythonCallId);
  }

  const isFinal = FINAL_STATUSES.includes(status);
  const ops = { $set: update };
  if (isFinal) ops.$unset = { activeLock: 1 };
  await Call.updateOne({ _id: call._id }, ops);

  // Keep the patient's "last call" in step with the newest call.
  const latest = await Call.findOne({ patient: call.patient }).sort({ createdAt: -1 }).select('_id');
  if (latest && String(latest._id) === String(call._id)) {
    await Patient.updateOne({ _id: call.patient }, { lastCallStatus: status, lastCallAt: update.endedAt || new Date() });
  }

  // A completed AI call fulfils the follow-up call it was made for.
  if (status === 'completed' && call.followUp) {
    const f = await FollowUp.findOneAndUpdate(
      { _id: call.followUp, status: 'pending', type: 'call' },
      { status: 'done', completedAt: new Date(), lastCall: call._id, notes: 'Completed by AI call' },
      { new: true }
    );
    if (f) await syncNextFollowUp(f.patient);
  }

  console.log(`Call ${call._id} → ${status} (via ${source})`);
  return { changed: true, status };
}
