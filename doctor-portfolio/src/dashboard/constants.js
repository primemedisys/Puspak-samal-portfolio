// Display labels for values stored by the backend.

export const CALL_STATUS = {
  queued: 'Queued',
  processing: 'In progress',
  completed: 'Completed',
  failed: 'Failed',
  no_answer: 'No answer',
  cancelled: 'Cancelled',
};

// Patient.lastCallStatus also has "never".
export const LAST_CALL_STATUS = { never: 'Not called', ...CALL_STATUS };

export const CALL_PURPOSE = {
  follow_up: 'Follow-up check',
  post_op_check: 'Post-operative check',
  appointment_reminder: 'Appointment reminder',
  general: 'General call',
};

export const FOLLOW_UP_STATUS = { pending: 'Pending', done: 'Done', missed: 'Missed', cancelled: 'Cancelled' };
export const FOLLOW_UP_TYPE = { call: 'Call', visit: 'Clinic visit' };

export const LANGUAGE = { or: 'Odia', hi: 'Hindi', en: 'English' };
export const GENDER = { male: 'Male', female: 'Female', other: 'Other' };

export const FOLLOW_UP_FILTERS = [
  { value: '', label: 'Any follow-up' },
  { value: 'due', label: 'Due & overdue' },
  { value: 'today', label: 'Due today' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'none', label: 'No follow-up' },
];

export const formatDuration = (sec) => {
  if (sec === null || sec === undefined) return '—';
  const s = Math.round(sec);
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m ${String(s % 60).padStart(2, '0')}s`;
};

// "2026-11-25T18:30:00.000Z" (IST midnight) → "26 Nov 2026"
export const formatDay = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }) : '—';

// IST midnight instant → "YYYY-MM-DD" for <input type="date">
export const toDateInput = (iso) => (iso ? new Date(new Date(iso).getTime() + 330 * 60000).toISOString().slice(0, 10) : '');

export const todayInput = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

// Relative label for a follow-up date compared to today in IST.
export function dueLabel(iso) {
  if (!iso) return null;
  const days = Math.round((Date.parse(`${toDateInput(iso)}T00:00:00Z`) - Date.parse(`${todayInput()}T00:00:00Z`)) / 86400000);
  if (days === 0) return { text: 'Today', tone: 'today' };
  if (days < 0) return { text: `${-days} day${days === -1 ? '' : 's'} overdue`, tone: 'overdue' };
  if (days === 1) return { text: 'Tomorrow', tone: 'soon' };
  return { text: `In ${days} days`, tone: days <= 7 ? 'soon' : 'later' };
}
