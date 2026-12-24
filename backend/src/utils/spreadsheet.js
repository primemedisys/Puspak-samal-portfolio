// Reads an uploaded CSV or .xlsx file (from memory – nothing is written to disk)
// and maps its columns to patient fields.
import { readSheet } from 'read-excel-file/node';
import { istMidnight } from './dates.js';

export const MAX_IMPORT_ROWS = 2000;

// Accepted column titles (compared lower-case, letters and digits only).
const HEADER_ALIASES = {
  name: ['name', 'patientname', 'fullname', 'patient'],
  phone: ['phone', 'mobile', 'phonenumber', 'mobilenumber', 'mobileno', 'phoneno', 'contact', 'contactnumber'],
  age: ['age'],
  gender: ['gender', 'sex'],
  dateOfBirth: ['dob', 'dateofbirth', 'birthdate'],
  category: ['category', 'medicalcategory', 'patientcategory'],
  treatmentCategory: ['treatment', 'treatmentcategory', 'diagnosis', 'disease'],
  surgeryName: ['surgery', 'surgeryname', 'procedure'],
  surgeryDate: ['surgerydate', 'dateofsurgery'],
  appointmentDate: ['appointmentdate', 'appointment', 'visitdate'],
  followUpDate: ['followupdate', 'followup', 'nextfollowup', 'nextfollowupdate'],
  preferredLanguage: ['language', 'preferredlanguage'],
  notes: ['notes', 'remarks', 'reason', 'comments'],
};

const normaliseHeader = (h) => String(h ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** Minimal RFC 4180 CSV parser: quoted fields, escaped quotes, commas/newlines inside quotes, BOM. */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const input = text.replace(/^﻿/, '');

  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ',') {
      row.push(field);
      field = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += c;
    }
  }
  if (field !== '' || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

/** Returns the sheet as a 2D array. Throws a user-friendly Error for unreadable files. */
export async function readRows(file) {
  const name = (file.originalname || '').toLowerCase();
  if (name.endsWith('.csv') || file.mimetype === 'text/csv') return parseCsv(file.buffer.toString('utf8'));
  if (name.endsWith('.xlsx')) {
    try {
      return await readSheet(file.buffer);
    } catch {
      throw new Error('The Excel file could not be read. Save it as .xlsx or .csv and try again.');
    }
  }
  throw new Error('Unsupported file type. Upload a .csv or .xlsx file.');
}

/** Maps the header row to field names. Returns { columns: {field: index}, unknown: [titles] }. */
export function mapHeaders(headerRow) {
  const columns = {};
  const unknown = [];
  headerRow.forEach((title, index) => {
    const key = normaliseHeader(title);
    if (!key) return;
    const field = Object.keys(HEADER_ALIASES).find((f) => HEADER_ALIASES[f].includes(key));
    if (field && columns[field] === undefined) columns[field] = index;
    else if (!field) unknown.push(String(title));
  });
  return { columns, unknown };
}

/**
 * Converts a cell to an IST-midnight Date. Accepts Date objects (Excel), Excel serial numbers,
 * "YYYY-MM-DD", and Indian-style "DD-MM-YYYY" / "DD/MM/YYYY" / "DD.MM.YYYY".
 * Returns undefined for empty cells and null for unreadable values.
 */
export function parseDateCell(value) {
  if (value === null || value === undefined || value === '') return undefined;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : istMidnight(value.toISOString().slice(0, 10));
  if (typeof value === 'number') {
    if (value > 20000 && value < 80000) return istMidnight(new Date((value - 25569) * 86400000).toISOString().slice(0, 10));
    return null;
  }
  const s = String(value).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return validYmd(m[1], m[2], m[3]);
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (m) return validYmd(m[3], m[2], m[1]);
  return null;
}

function validYmd(y, mo, d) {
  const ymd = `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const check = new Date(`${ymd}T00:00:00Z`);
  if (Number.isNaN(check.getTime()) || check.toISOString().slice(0, 10) !== ymd) return null;
  return istMidnight(ymd);
}

export function parseGender(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return undefined;
  if (['m', 'male'].includes(v)) return 'male';
  if (['f', 'female'].includes(v)) return 'female';
  if (['o', 'other', 'others'].includes(v)) return 'other';
  return null;
}

export function parseLanguage(value) {
  const v = String(value ?? '').trim().toLowerCase();
  if (!v) return undefined;
  if (['or', 'od', 'odia', 'oriya'].includes(v)) return 'or';
  if (['hi', 'hindi'].includes(v)) return 'hi';
  if (['en', 'english'].includes(v)) return 'en';
  return null;
}

export const cellText = (value) => (value === null || value === undefined ? '' : String(value).trim());
