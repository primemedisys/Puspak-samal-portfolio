import FollowUp from '../models/FollowUp.js';
import Patient from '../models/Patient.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import { addDays, istDayRange, istMidnight } from '../utils/dates.js';
import { syncNextFollowUp } from '../services/followUpService.js';

const PATIENT_FIELDS = 'name phone patientCode category lastCallStatus doNotCall preferredLanguage';

// GET /api/v1/follow-ups?date=today|overdue|due|upcoming|week&status=&category=&search=&from=&to=
export async function listFollowUps(req, res) {
  const q = req.query;
  const filter = {};
  const today = istDayRange();

  // Date filters refer to work still to do, so they default to pending follow-ups.
  if (q.status) filter.status = { $in: q.status.split(',') };
  else if (q.date) filter.status = 'pending';

  const ranges = {
    today: { $gte: today.start, $lt: today.end },
    overdue: { $lt: today.start },
    due: { $lt: today.end },
    upcoming: { $gte: today.end },
    week: { $gte: today.start, $lt: addDays(today.start, 7) },
  };
  if (ranges[q.date]) filter.dueDate = ranges[q.date];
  if (q.from || q.to) {
    filter.dueDate = {
      ...(q.from && { $gte: istMidnight(q.from) }),
      ...(q.to && { $lt: addDays(istMidnight(q.to), 1) }),
    };
  }
  if (q.type) filter.type = q.type;
  if (q.patient) filter.patient = q.patient;

  // Patient-based filters: active patients only, optionally by category or search text.
  const patientFilter = { archivedAt: { $exists: false } };
  if (q.category) patientFilter.category = { $in: q.category.split(',') };
  if (q.search) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    const digits = q.search.replace(/\D/g, '');
    patientFilter.$or = [{ name: rx }, { patientCode: rx }, ...(digits.length >= 3 ? [{ phone: new RegExp(digits) }] : [])];
  }
  if (!q.patient) {
    const ids = await Patient.find(patientFilter).distinct('_id');
    filter.patient = { $in: ids };
  }

  const pg = getPagination(q, { defaultLimit: 25, maxLimit: 200 });
  const [items, total] = await Promise.all([
    FollowUp.find(filter)
      .sort({ dueDate: q.status === 'done' ? -1 : 1 })
      .skip(pg.skip)
      .limit(pg.limit)
      .populate({ path: 'patient', select: PATIENT_FIELDS, populate: { path: 'category', select: 'name' } })
      .populate('completedBy', 'name'),
    FollowUp.countDocuments(filter),
  ]);
  sendSuccess(res, { data: { items, pagination: paginationMeta(pg, total) } });
}

// POST /api/v1/follow-ups   { patient, dueDate (YYYY-MM-DD), type?, notes? }
export async function createFollowUp(req, res) {
  const patient = await Patient.findById(req.body.patient).select('archivedAt patientCode');
  if (!patient || patient.archivedAt) throw new ApiError(404, 'Patient not found.', { code: 'NOT_FOUND' });

  const followUp = await FollowUp.create({
    patient: patient._id,
    dueDate: istMidnight(req.body.dueDate),
    type: req.body.type,
    notes: req.body.notes,
    createdBy: req.user._id,
  });
  await syncNextFollowUp(patient._id);
  sendSuccess(res, { status: 201, message: 'Follow-up scheduled.', data: { followUp } });
}

// PUT /api/v1/follow-ups/:id   { dueDate?, type?, status?, notes? }
export async function updateFollowUp(req, res) {
  const followUp = await FollowUp.findById(req.params.id);
  if (!followUp) throw new ApiError(404, 'Follow-up not found.', { code: 'NOT_FOUND' });

  const { dueDate, type, status, notes } = req.body;
  if (dueDate) followUp.dueDate = istMidnight(dueDate);
  if (type) followUp.type = type;
  if (notes !== undefined) followUp.notes = notes || undefined;
  if (status && status !== followUp.status) {
    followUp.status = status;
    if (status === 'done') {
      followUp.completedAt = new Date();
      followUp.completedBy = req.user._id;
    } else {
      followUp.completedAt = undefined;
      followUp.completedBy = undefined;
    }
  }
  await followUp.save();
  await syncNextFollowUp(followUp.patient);

  const labels = { done: 'Follow-up marked as done.', missed: 'Follow-up marked as missed.', cancelled: 'Follow-up cancelled.' };
  sendSuccess(res, { message: labels[status] || 'Follow-up updated.', data: { followUp } });
}
