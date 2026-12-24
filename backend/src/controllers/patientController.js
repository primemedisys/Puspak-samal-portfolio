import Patient from '../models/Patient.js';
import Category from '../models/Category.js';
import FollowUp from '../models/FollowUp.js';
import Call from '../models/Call.js';
import { nextSequence } from '../models/Counter.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { escapeRegex, getPagination, paginationMeta } from '../utils/pagination.js';
import { addDays, istDayRange, istMidnight } from '../utils/dates.js';
import { normalizePhone } from '../utils/phone.js';
import { setNextFollowUp, syncNextFollowUp } from '../services/followUpService.js';
import {
  MAX_IMPORT_ROWS,
  cellText,
  mapHeaders,
  parseDateCell,
  parseGender,
  parseLanguage,
  readRows,
} from '../utils/spreadsheet.js';

const formatCode = (n) => `PS-${String(n).padStart(6, '0')}`;

const SORTS = {
  name: { name: 1 },
  '-name': { name: -1 },
  createdAt: { createdAt: 1 },
  '-createdAt': { createdAt: -1 },
  nextFollowUpDate: { nextFollowUpDate: 1, name: 1 },
  '-nextFollowUpDate': { nextFollowUpDate: -1, name: 1 },
  patientCode: { patientCode: 1 },
  '-patientCode': { patientCode: -1 },
};

/** Builds the Mongo filter for the patient list from query parameters. */
function buildFilter(q) {
  const filter = q.archived === 'true' ? { archivedAt: { $exists: true } } : { archivedAt: { $exists: false } };

  if (q.search) {
    const term = q.search.trim();
    const rx = new RegExp(escapeRegex(term), 'i');
    const digits = term.replace(/\D/g, '');
    filter.$or = [{ name: rx }, { patientCode: rx }, { treatmentCategory: rx }];
    if (digits.length >= 3) filter.$or.push({ phone: new RegExp(escapeRegex(digits)) });
  }
  if (q.category) filter.category = { $in: q.category.split(',') };
  if (q.gender) filter.gender = q.gender;
  if (q.lastCallStatus) filter.lastCallStatus = { $in: q.lastCallStatus.split(',') };
  if (q.treatment) filter.treatmentCategory = new RegExp(escapeRegex(q.treatment), 'i');
  if (q.doNotCall === 'true') filter.doNotCall = true;
  if (q.doNotCall === 'false') filter.doNotCall = { $ne: true };

  const today = istDayRange();
  switch (q.followUp) {
    case 'today':
      filter.nextFollowUpDate = { $gte: today.start, $lt: today.end };
      break;
    case 'overdue':
      filter.nextFollowUpDate = { $lt: today.start };
      break;
    case 'due': // overdue + today – the usual "who needs a call today" list
      filter.nextFollowUpDate = { $lt: today.end };
      break;
    case 'upcoming':
      filter.nextFollowUpDate = { $gte: today.end };
      break;
    case 'week':
      filter.nextFollowUpDate = { $gte: today.start, $lt: addDays(today.start, 7) };
      break;
    case 'none':
      filter.nextFollowUpDate = { $exists: false };
      break;
    default:
      break;
  }
  if (q.followUpFrom || q.followUpTo) {
    filter.nextFollowUpDate = {
      ...(q.followUpFrom && { $gte: istMidnight(q.followUpFrom) }),
      ...(q.followUpTo && { $lt: addDays(istMidnight(q.followUpTo), 1) }),
    };
  }
  return filter;
}

// GET /api/v1/patients
// ?idsOnly=true returns just the ids of every matching patient (for "select all filtered").
export async function listPatients(req, res) {
  // Archived records are an admin view; receptionists always get active patients.
  const filter = buildFilter(req.user.role === 'admin' ? req.query : { ...req.query, archived: undefined });

  if (req.query.idsOnly === 'true') {
    const docs = await Patient.find(filter).select('_id').limit(1000).lean();
    return sendSuccess(res, { data: { ids: docs.map((d) => d._id), total: docs.length, capped: docs.length === 1000 } });
  }

  const pg = getPagination(req.query, { defaultLimit: 25, maxLimit: 200 });
  const [items, total] = await Promise.all([
    Patient.find(filter)
      .sort(SORTS[req.query.sort] || SORTS['-createdAt'])
      .skip(pg.skip)
      .limit(pg.limit)
      .populate('category', 'name slug'),
    Patient.countDocuments(filter),
  ]);
  sendSuccess(res, { data: { items, pagination: paginationMeta(pg, total) } });
}

// GET /api/v1/patients/:id
export async function getPatient(req, res) {
  const patient = await Patient.findById(req.params.id)
    .populate('category', 'name slug')
    .populate('createdBy updatedBy archivedBy', 'name');
  if (!patient) throw new ApiError(404, 'Patient not found.', { code: 'NOT_FOUND' });

  const [followUps, calls] = await Promise.all([
    FollowUp.find({ patient: patient._id }).sort({ dueDate: -1 }).limit(50).populate('completedBy', 'name'),
    Call.find({ patient: patient._id }).sort({ createdAt: -1 }).limit(20).select('-transcript').populate('initiatedBy', 'name'),
  ]);
  sendSuccess(res, { data: { patient, followUps, calls } });
}

async function assertCategory(id) {
  const category = await Category.findById(id);
  if (!category || !category.isActive) {
    throw new ApiError(422, 'Choose an active patient category.', {
      code: 'VALIDATION_ERROR',
      details: [{ field: 'category', message: 'Choose an active patient category.' }],
    });
  }
}

async function assertNotDuplicate(name, phone, exceptId) {
  const dup = await Patient.findOne({
    phone,
    name: new RegExp(`^${escapeRegex(name)}$`, 'i'),
    archivedAt: { $exists: false },
    ...(exceptId && { _id: { $ne: exceptId } }),
  }).select('patientCode');
  if (dup) {
    throw new ApiError(409, `A patient with this name and phone already exists (${dup.patientCode}).`, {
      code: 'DUPLICATE',
      details: [{ field: 'phone', message: 'Already registered for this name' }],
    });
  }
}

// Fields staff can set from the patient form.
function pickPatientFields(body) {
  const out = {};
  const simple = ['name', 'age', 'gender', 'preferredLanguage', 'category', 'treatmentCategory', 'notes', 'doNotCall'];
  for (const key of simple) if (body[key] !== undefined) out[key] = body[key] === '' ? undefined : body[key];
  if (body.phone !== undefined) out.phone = normalizePhone(body.phone);
  for (const key of ['dateOfBirth', 'appointmentDate']) {
    if (body[key] !== undefined) out[key] = body[key] ? istMidnight(body[key]) : undefined;
  }
  if (body.surgery !== undefined) {
    out.surgery = {
      name: body.surgery?.name || undefined,
      date: body.surgery?.date ? istMidnight(body.surgery.date) : undefined,
      notes: body.surgery?.notes || undefined,
    };
  }
  return out;
}

// POST /api/v1/patients
export async function createPatient(req, res) {
  const fields = pickPatientFields(req.body);
  await assertCategory(fields.category);
  await assertNotDuplicate(fields.name, fields.phone);

  const patient = await Patient.create({
    ...fields,
    patientCode: formatCode(await nextSequence('patient')),
    createdBy: req.user._id,
    updatedBy: req.user._id,
  });
  if (req.body.followUpDate) await setNextFollowUp(patient._id, istMidnight(req.body.followUpDate), req.user._id);

  const saved = await Patient.findById(patient._id).populate('category', 'name slug');
  sendSuccess(res, { status: 201, message: `Patient ${saved.patientCode} added.`, data: { patient: saved } });
}

// PUT /api/v1/patients/:id   (only the fields sent are changed)
export async function updatePatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient || patient.archivedAt) throw new ApiError(404, 'Patient not found.', { code: 'NOT_FOUND' });

  const fields = pickPatientFields(req.body);
  if (fields.category && String(fields.category) !== String(patient.category)) await assertCategory(fields.category);
  if (fields.name || fields.phone) await assertNotDuplicate(fields.name ?? patient.name, fields.phone ?? patient.phone, patient._id);

  patient.set({ ...fields, updatedBy: req.user._id });
  await patient.save();
  if (req.body.followUpDate) await setNextFollowUp(patient._id, istMidnight(req.body.followUpDate), req.user._id);

  const saved = await Patient.findById(patient._id).populate('category', 'name slug');
  sendSuccess(res, { message: 'Patient updated.', data: { patient: saved } });
}

// DELETE /api/v1/patients/:id   (admin) – archives the record and cancels pending follow-ups.
export async function archivePatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient || patient.archivedAt) throw new ApiError(404, 'Patient not found.', { code: 'NOT_FOUND' });

  patient.archivedAt = new Date();
  patient.archivedBy = req.user._id;
  await patient.save();
  await FollowUp.updateMany({ patient: patient._id, status: 'pending' }, { status: 'cancelled', notes: 'Patient archived' });
  await syncNextFollowUp(patient._id);

  sendSuccess(res, { message: `Patient ${patient.patientCode} archived. Call history is kept.` });
}

// PATCH /api/v1/patients/:id/restore   (admin)
export async function restorePatient(req, res) {
  const patient = await Patient.findById(req.params.id);
  if (!patient || !patient.archivedAt) throw new ApiError(404, 'Archived patient not found.', { code: 'NOT_FOUND' });
  patient.archivedAt = undefined;
  patient.archivedBy = undefined;
  patient.updatedBy = req.user._id;
  await patient.save();
  sendSuccess(res, { message: `Patient ${patient.patientCode} restored.`, data: { patient } });
}

/**
 * POST /api/v1/patients/import   (multipart: file=.csv|.xlsx)
 * Query: dryRun=true (validate only), onDuplicate=skip|update, defaultCategory=<id>
 */
export async function importPatients(req, res) {
  if (!req.file) throw new ApiError(422, 'Attach a .csv or .xlsx file in the "file" field.', { code: 'VALIDATION_ERROR' });
  const dryRun = req.query.dryRun === 'true';
  const onDuplicate = req.query.onDuplicate === 'update' ? 'update' : 'skip';

  let rows;
  try {
    rows = await readRows(req.file);
  } catch (err) {
    throw new ApiError(422, err.message, { code: 'BAD_FILE' });
  }
  rows = rows.filter((r) => r.some((c) => cellText(c) !== ''));
  if (rows.length < 2) throw new ApiError(422, 'The file has no patient rows.', { code: 'BAD_FILE' });
  if (rows.length - 1 > MAX_IMPORT_ROWS) {
    throw new ApiError(422, `Import up to ${MAX_IMPORT_ROWS} patients at a time.`, { code: 'TOO_MANY_ROWS' });
  }

  const { columns, unknown } = mapHeaders(rows[0]);
  if (columns.name === undefined || columns.phone === undefined) {
    throw new ApiError(422, 'The file needs "Name" and "Phone" columns.', { code: 'BAD_FILE', details: [{ field: 'headers', message: 'Name and Phone columns are required' }] });
  }

  const categories = await Category.find({ isActive: true }).lean();
  const findCategory = (text) => {
    const t = text.toLowerCase();
    return categories.find((c) => c.name.toLowerCase() === t || c.slug === t);
  };
  let defaultCategory = null;
  if (req.query.defaultCategory) {
    defaultCategory = categories.find((c) => String(c._id) === req.query.defaultCategory);
    if (!defaultCategory) throw new ApiError(422, 'The default category is not active.', { code: 'VALIDATION_ERROR' });
  }

  const errors = [];
  const valid = [];
  const seenInFile = new Set();
  const get = (row, field) => (columns[field] === undefined ? undefined : row[columns[field]]);

  rows.slice(1).forEach((row, i) => {
    const rowNo = i + 2; // spreadsheet row number (header is row 1)
    const fail = (message) => errors.push({ row: rowNo, message });

    const name = cellText(get(row, 'name'));
    const phone = normalizePhone(cellText(get(row, 'phone')));
    if (name.length < 2) return fail('Name is missing.');
    if (!phone) return fail(`Invalid phone number "${cellText(get(row, 'phone'))}".`);

    const categoryText = cellText(get(row, 'category'));
    const category = categoryText ? findCategory(categoryText) : defaultCategory;
    if (!category) return fail(categoryText ? `Unknown category "${categoryText}".` : 'Category is missing.');

    const ageText = cellText(get(row, 'age'));
    const age = ageText ? Number(ageText) : undefined;
    if (ageText && (!Number.isFinite(age) || age < 0 || age > 120)) return fail(`Invalid age "${ageText}".`);

    const gender = parseGender(get(row, 'gender'));
    if (gender === null) return fail(`Invalid gender "${cellText(get(row, 'gender'))}" (use Male, Female or Other).`);
    const preferredLanguage = parseLanguage(get(row, 'preferredLanguage'));
    if (preferredLanguage === null) return fail('Invalid language (use Odia, Hindi or English).');

    const dates = {};
    for (const field of ['dateOfBirth', 'surgeryDate', 'appointmentDate', 'followUpDate']) {
      const d = parseDateCell(get(row, field));
      if (d === null) return fail(`Invalid ${field.replace(/([A-Z])/g, ' $1').toLowerCase()} "${cellText(get(row, field))}" (use DD-MM-YYYY).`);
      dates[field] = d;
    }

    const key = `${name.toLowerCase()}|${phone}`;
    if (seenInFile.has(key)) return fail('Duplicate of an earlier row in this file.');
    seenInFile.add(key);

    valid.push({
      rowNo,
      key,
      data: {
        name,
        phone,
        age: age === undefined ? undefined : Math.round(age),
        gender,
        preferredLanguage: preferredLanguage || 'or',
        dateOfBirth: dates.dateOfBirth,
        category: category._id,
        treatmentCategory: cellText(get(row, 'treatmentCategory')) || undefined,
        surgery: cellText(get(row, 'surgeryName')) || dates.surgeryDate ? { name: cellText(get(row, 'surgeryName')) || undefined, date: dates.surgeryDate } : undefined,
        appointmentDate: dates.appointmentDate,
        notes: cellText(get(row, 'notes')).slice(0, 2000) || undefined,
      },
      followUpDate: dates.followUpDate,
      categoryName: category.name,
    });
  });

  // Match against existing (non-archived) patients by name + phone.
  const existing = await Patient.find({ phone: { $in: [...new Set(valid.map((v) => v.data.phone))] }, archivedAt: { $exists: false } })
    .select('name phone patientCode')
    .lean();
  const existingByKey = new Map(existing.map((p) => [`${p.name.toLowerCase()}|${p.phone}`, p]));

  const toCreate = valid.filter((v) => !existingByKey.has(v.key));
  const duplicates = valid.filter((v) => existingByKey.has(v.key));

  const summary = {
    totalRows: rows.length - 1,
    validRows: valid.length,
    newPatients: toCreate.length,
    duplicates: duplicates.length,
    onDuplicate,
    errors,
    ignoredColumns: unknown,
  };

  if (dryRun) {
    return sendSuccess(res, {
      message: `${valid.length} of ${summary.totalRows} rows are ready to import.`,
      data: {
        ...summary,
        preview: valid.slice(0, 20).map((v) => ({
          row: v.rowNo,
          name: v.data.name,
          phone: v.data.phone,
          category: v.categoryName,
          followUpDate: v.followUpDate,
          existing: existingByKey.get(v.key)?.patientCode,
        })),
      },
    });
  }

  let created = 0;
  let updated = 0;
  if (toCreate.length) {
    const first = await nextSequence('patient', toCreate.length);
    const docs = toCreate.map((v, i) => ({
      ...v.data,
      patientCode: formatCode(first + i),
      nextFollowUpDate: v.followUpDate,
      createdBy: req.user._id,
      updatedBy: req.user._id,
    }));
    const inserted = await Patient.insertMany(docs);
    created = inserted.length;
    const followUps = inserted
      .map((p, i) => toCreate[i].followUpDate && { patient: p._id, dueDate: toCreate[i].followUpDate, type: 'call', createdBy: req.user._id })
      .filter(Boolean);
    if (followUps.length) await FollowUp.insertMany(followUps);
  }

  if (onDuplicate === 'update') {
    for (const v of duplicates) {
      const target = existingByKey.get(v.key);
      const set = Object.fromEntries(Object.entries(v.data).filter(([, val]) => val !== undefined));
      await Patient.updateOne({ _id: target._id }, { $set: { ...set, updatedBy: req.user._id } });
      if (v.followUpDate) await setNextFollowUp(target._id, v.followUpDate, req.user._id);
      updated++;
    }
  }

  sendSuccess(res, {
    status: 201,
    message: `Imported ${created} new patient${created === 1 ? '' : 's'}${updated ? `, updated ${updated}` : ''}${errors.length ? `, ${errors.length} row(s) skipped with errors` : ''}.`,
    data: { ...summary, created, updated, skipped: onDuplicate === 'skip' ? duplicates.length : 0 },
  });
}
