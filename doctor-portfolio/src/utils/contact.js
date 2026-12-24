// Links for phone calls and WhatsApp. Numbers come from the doctor's settings (dashboard → Portfolio).

/** "917873366631" + text → https://wa.me/917873366631?text=... (text is URL-encoded). */
export const whatsappUrl = (number, text) => {
  const digits = String(number || '').replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
};

export const telHref = (tel) => (tel ? `tel:${String(tel).replace(/[^\d+]/g, '')}` : null);

/** "+917873366631" → "+91 78733 66631" (other formats unchanged). */
export const displayPhone = (tel) => {
  const d = String(tel || '').replace(/[^\d+]/g, '');
  return /^\+91\d{10}$/.test(d) ? `+91 ${d.slice(3, 8)} ${d.slice(8)}` : tel;
};

export const SOCIAL_LABELS = { linkedin: 'LinkedIn', facebook: 'Facebook', instagram: 'Instagram', youtube: 'YouTube' };
