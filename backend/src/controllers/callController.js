import { randomUUID } from 'node:crypto';
import Call, { ACTIVE_CALL_STATUSES, CALL_STATUSES } from '../models/Call.js';
import Patient from '../models/Patient.js';
import FollowUp from '../models/FollowUp.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import { addDays, istMidnight } from '../utils/dates.js';
import * as agent from '../services/pythonAgentService.js';
import { applyCallUpdate } from '../services/callUpdateService.js';

export const MAX_BULK_CALLS = 200;

const REJECT_REASONS = {
  not_found: 'Patient not found or archived',
  do_not_call: 'Patient opted out of automated calls',
  invalid_phone: 'Phone number is not valid for calling',
  already_in_queue: 'Already has a call in the queue',
};

const batchSummary = (calls) => ({
  batchId: calls[0]?.batchId,
  total: calls.length,
  byStatus: calls.reduce((acc, c) => ({ ...acc, [c.status]: (acc[c.status] || 0) + 1 }), {}),
});

/**
 * POST /api/v1/calls/bulk   { patientIds: [], purpose?, requestKey }
 *
 * 1. Same requestKey again (double click / retry) → returns the earlier result, places nothing new.
 * 2. AI service not configured → 503, nothing stored.
 * 3. Checks each patient: exists, not archived, not opted out, valid phone, no call already queued.
 * 4. Stores eligible calls as "queued" (a unique index blocks duplicates even under concurrent requests).
 * 5. Forwards them to the Python service. If it fails, the stored calls are marked "failed" with the reason.
 */
export async function createBulkCalls(req, res) {
  const { patientIds, purpose = 'follow_up', requestKey } = req.body;

  const earlier = await Call.find({ requestKey }).select('batchId status');
  if (earlier.length) {
    return sendSuccess(res, { message: 'This calling request was already submitted.', data: { ...batchSummary(earlier), duplicateRequest: true } });
  }

  if (!agent.isConfigured()) {
    throw new ApiError(503, 'The AI calling service is not connected yet, so no calls were placed.', { code: 'AI_SERVICE_NOT_CONFIGURED' });
  }

  const uniqueIds = [...new Set(patientIds.map(String))];
  const [patients, activeCalls] = await Promise.all([
    Patient.find({ _id: { $in: uniqueIds }, archivedAt: { $exists: false } }).lean(),
    Call.find({ patient: { $in: uniqueIds }, activeLock: true }).select('patient').lean(),
  ]);
  const byId = new Map(patients.map((p) => [String(p._id), p]));
  const busy = new Set(activeCalls.map((c) => String(c.patient)));

  const rejected = [];
  const eligible = [];
  for (const id of uniqueIds) {
    const p = byId.get(id);
    const reason = !p ? 'not_found' : p.doNotCall ? 'do_not_call' : !/^\+\d{8,15}$/.test(p.phone) ? 'invalid_phone' : busy.has(id) ? 'already_in_queue' : null;
    if (reason) rejected.push({ patientId: id, name: p?.name, reason, message: REJECT_REASONS[reason] });
    else eligible.push(p);
  }

  if (!eligible.length) {
    throw new ApiError(422, 'None of the selected patients can be called right now.', { code: 'NO_ELIGIBLE_PATIENTS', details: rejected });
  }

  // The earliest pending follow-up is linked so the call result can close it later.
  const followUps = await FollowUp.find({ patient: { $in: eligible.map((p) => p._id) }, status: 'pending' }).sort({ dueDate: 1 }).lean();
  const followUpByPatient = new Map();
  for (const f of followUps) if (!followUpByPatient.has(String(f.patient))) followUpByPatient.set(String(f.patient), f._id);

  const batchId = randomUUID();
  const docs = eligible.map((p) => ({
    patient: p._id,
    patientName: p.name,
    patientPhone: p.phone,
    followUp: followUpByPatient.get(String(p._id)),
    purpose,
    status: 'queued',
    activeLock: true,
    batchId,
    requestKey,
    initiatedBy: req.user._id,
  }));

  let queued = [];
  try {
    queued = await Call.insertMany(docs, { ordered: false });
  } catch (err) {
    // Only duplicate-key conflicts are expected: another request queued some of these patients a moment ago.
    const writeErrors = err.writeErrors || [];
    if (err.code !== 11000 && !(writeErrors.length && writeErrors.every((w) => w.code === 11000 || w.err?.code === 11000))) throw err;
    queued = err.insertedDocs || [];
    const queuedIds = new Set(queued.map((c) => String(c.patient)));
    for (const p of eligible) {
      if (!queuedIds.has(String(p._id))) rejected.push({ patientId: String(p._id), name: p.name, reason: 'already_in_queue', message: REJECT_REASONS.already_in_queue });
    }
    if (!queued.length) throw new ApiError(409, 'These patients were just queued by another request.', { code: 'ALREADY_QUEUED', details: rejected });
  }

  const byPatient = new Map(queued.map((c) => [String(c.patient), c]));
  const patientsById = new Map(eligible.map((p) => [String(p._id), p]));

  try {
    const result = await agent.startBulkCalls({
      batch_id: batchId,
      calls: queued.map((c) => {
        const p = patientsById.get(String(c.patient));
        return {
          external_patient_id: String(p._id),
          external_call_ref: String(c._id),
          name: p.name,
          phone: p.phone,
          language: p.preferredLanguage,
          purpose,
          context: { patient_code: p.patientCode, treatment: p.treatmentCategory, surgery: p.surgery?.name },
        };
      }),
    });

    const acceptedIds = new Set();
    for (const a of result.accepted) {
      const call = byPatient.get(String(a.external_patient_id));
      if (!call) continue;
      acceptedIds.add(String(call._id));
      await Call.updateOne({ _id: call._id }, { pythonCallId: String(a.call_id), lastSyncedAt: new Date() });
    }
    // Anything the Python service did not confirm is failed – never assumed to be queued.
    const notAccepted = queued.filter((c) => !acceptedIds.has(String(c._id)));
    for (const c of notAccepted) {
      const r = result.rejected.find((x) => String(x.external_patient_id) === String(c.patient));
      await Call.updateOne({ _id: c._id }, { status: 'failed', $unset: { activeLock: 1 }, failureReason: r?.reason ? `Rejected by AI service: ${r.reason}` : 'Not confirmed by the AI service' });
    }
    await Patient.updateMany({ _id: { $in: queued.filter((c) => acceptedIds.has(String(c._id))).map((c) => c.patient) } }, { lastCallStatus: 'queued', lastCallAt: new Date() });

    const accepted = acceptedIds.size;
    sendSuccess(res, {
      status: 201,
      message: `${accepted} call${accepted === 1 ? '' : 's'} sent to the AI agent${rejected.length + notAccepted.length ? `; ${rejected.length + notAccepted.length} not queued` : ''}.`,
      data: { batchId, queued: accepted, failed: notAccepted.length, rejected },
    });
  } catch (err) {
    const reason = err instanceof agent.AgentError ? err.message : 'Unexpected error while contacting the AI service.';
    await Call.updateMany({ _id: { $in: queued.map((c) => c._id) } }, { status: 'failed', failureReason: reason, $unset: { activeLock: 1 } });
    await Patient.updateMany({ _id: { $in: queued.map((c) => c.patient) } }, { lastCallStatus: 'failed', lastCallAt: new Date() });
    throw new ApiError(err.status || 502, `${reason} No calls were placed.`, { code: err.code || 'AI_SERVICE_ERROR', details: { batchId } });
  }
}

// GET /api/v1/calls?status=&from=&to=&search=&patient=&batchId=&purpose=
export async function listCalls(req, res) {
  const q = req.query;
  const filter = {};
  if (q.status) filter.status = { $in: q.status.split(',') };
  if (q.patient) filter.patient = q.patient;
  if (q.batchId) filter.batchId = q.batchId;
  if (q.purpose) filter.purpose = q.purpose;
  if (q.from || q.to) {
    filter.createdAt = { ...(q.from && { $gte: istMidnight(q.from) }), ...(q.to && { $lt: addDays(istMidnight(q.to), 1) }) };
  }
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    const digits = q.search.replace(/\D/g, '');
    filter.$or = [{ patientName: rx }, ...(digits.length >= 3 ? [{ patientPhone: new RegExp(digits) }] : [])];
  }

  const pg = getPagination(q, { defaultLimit: 25, maxLimit: 100 });
  const { status: _ignored, ...countFilter } = filter;
  const [items, total, counts] = await Promise.all([
    Call.find(filter).sort({ createdAt: -1 }).skip(pg.skip).limit(pg.limit).select('-transcript').populate('initiatedBy', 'name'),
    Call.countDocuments(filter),
    Call.aggregate([{ $match: countFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
  ]);
  sendSuccess(res, {
    data: {
      items,
      pagination: paginationMeta(pg, total),
      counts: Object.fromEntries(CALL_STATUSES.map((s) => [s, counts.find((c) => c._id === s)?.count || 0])),
    },
  });
}

// GET /api/v1/calls/:id
export async function getCall(req, res) {
  const call = await Call.findById(req.params.id)
    .populate({ path: 'patient', select: 'name phone patientCode age gender category treatmentCategory surgery doNotCall lastCallStatus archivedAt', populate: { path: 'category', select: 'name' } })
    .populate('initiatedBy', 'name')
    .populate('followUp', 'dueDate status type');
  if (!call) throw new ApiError(404, 'Call not found.', { code: 'NOT_FOUND' });
  sendSuccess(res, { data: { call } });
}

// POST /api/v1/calls/:id/sync – fetch the latest status of one call from the Python service now.
export async function syncCall(req, res) {
  const call = await Call.findById(req.params.id);
  if (!call) throw new ApiError(404, 'Call not found.', { code: 'NOT_FOUND' });
  if (!call.pythonCallId) {
    throw new ApiError(422, 'This call was never accepted by the AI service, so there is no status to fetch.', { code: 'NOT_SENT' });
  }
  let remote;
  try {
    remote = await agent.getCall(call.pythonCallId);
  } catch (err) {
    throw new ApiError(err.status || 502, err.message, { code: err.code || 'AI_SERVICE_ERROR' });
  }
  const result = await applyCallUpdate(call, { ...remote, call_id: call.pythonCallId }, 'manual refresh');
  sendSuccess(res, {
    message: result.changed ? 'Call status updated from the AI service.' : 'No new information from the AI service.',
    data: { result },
  });
}

// GET /api/v1/calls/:id/recording – streams the call recording from the Python service to logged-in staff.
// The Python URL is never exposed; Range requests are forwarded so the audio player can seek.
export async function streamRecording(req, res) {
  const call = await Call.findById(req.params.id).select('+recording.ref');
  if (!call) throw new ApiError(404, 'Call not found.', { code: 'NOT_FOUND' });
  if (!call.recording?.available) throw new ApiError(404, 'No recording is available for this call.', { code: 'NO_RECORDING' });

  let upstream;
  try {
    upstream = await agent.openRecording(call.recording.ref || call.pythonCallId, req.get('range'));
  } catch (err) {
    throw new ApiError(err.status || 502, err.message, { code: err.code || 'AI_SERVICE_ERROR' });
  }

  // Audit trail without patient details.
  console.log(`Recording of call ${call._id} streamed to user ${req.user._id} (${req.user.role})`);

  const type = String(upstream.headers['content-type'] || '');
  res.status(upstream.status);
  res.set({
    'Content-Type': /^audio\//.test(type) ? type : 'audio/mpeg',
    'Cache-Control': 'private, no-store',
    'Content-Disposition': 'inline',
    // Only this response may be embedded by the dashboard's <audio> element on another origin (still login-protected).
    'Cross-Origin-Resource-Policy': 'cross-origin',
    'Accept-Ranges': upstream.headers['accept-ranges'] || 'bytes',
    ...(upstream.headers['content-length'] && { 'Content-Length': upstream.headers['content-length'] }),
    ...(upstream.headers['content-range'] && { 'Content-Range': upstream.headers['content-range'] }),
  });
  upstream.data.on('error', () => res.destroy());
  req.on('close', () => upstream.data.destroy());
  upstream.data.pipe(res);
}

// GET /api/v1/calls/agent-status – whether AI calling can be used right now.
// Receptionists only see whether it works; the AI service's own details are for the admin.
export async function agentStatus(req, res) {
  const { details, ...status } = await agent.checkHealth();
  sendSuccess(res, { data: req.user.role === 'admin' ? { ...status, details } : status });
}

export { ACTIVE_CALL_STATUSES };
