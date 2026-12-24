// Normalises phone numbers to E.164. Ten-digit Indian mobile numbers get +91.
// Returns null when the input is not a usable number.
export function normalizePhone(raw) {
  if (!raw) return null;
  const value = String(raw).trim();
  const digits = value.replace(/\D/g, '');

  if (/^[6-9]\d{9}$/.test(digits)) return `+91${digits}`;
  if (/^0[6-9]\d{9}$/.test(digits)) return `+91${digits.slice(1)}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return `+${digits}`;
  if (value.startsWith('+') && /^\d{8,15}$/.test(digits)) return `+${digits}`;
  return null;
}

export const looksLikeEmail = (value) => typeof value === 'string' && value.includes('@');
