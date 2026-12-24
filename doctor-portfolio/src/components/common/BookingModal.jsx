import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CalendarCheck, CircleCheck, ExternalLink, Info, Phone, TriangleAlert } from 'lucide-react';
import Modal from './Modal';
import Button from '../ui/Button';
import SocialIcon from '../ui/SocialIcon';
import { usePortfolio } from '../../context/PortfolioContext';
import { submitEnquiry } from '../../services/enquiryService';
import { getErrorMessage } from '../../services/api';
import { displayPhone, telHref, whatsappUrl } from '../../utils/contact';
import { cn } from '../../utils/cn';

const BookingContext = createContext(null);

/** `const { openBooking } = useBooking(); openBooking(clinicId?)` – opens the appointment request modal. */
export const useBooking = () => useContext(BookingContext);

const TIMES = ['Morning', 'Afternoon', 'Evening', 'Any time'];
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const prettyDate = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

const EMPTY = { name: '', phone: '', email: '', clinic: '', date: '', time: '', reason: '', consent: false, website: '' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Please enter the patient’s name.';
  if (!/^(\+?91[\s-]?)?[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid 10-digit mobile number.';
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Enter a valid email address or leave it empty.';
  if (!f.clinic) e.clinic = 'Choose a clinic.';
  if (!f.date) e.date = 'Choose a date.';
  else if (f.date < today()) e.date = 'Choose today or a later date.';
  if (!f.time) e.time = 'Choose a preferred time.';
  if (f.reason.trim().length < 5) e.reason = 'Briefly describe the reason (at least 5 characters).';
  if (!f.consent) e.consent = 'Please agree so the clinic can contact you.';
  return e;
}

export function BookingProvider({ children }) {
  const [state, setState] = useState({ open: false, clinicId: '' });
  const openBooking = useCallback((clinicId = '') => setState({ open: true, clinicId }), []);
  const close = useCallback(() => setState((s) => ({ ...s, open: false })), []);
  const value = useMemo(() => ({ openBooking }), [openBooking]);
  return (
    <BookingContext.Provider value={value}>
      {children}
      {state.open && <BookingModal initialClinic={state.clinicId} onClose={close} />}
    </BookingContext.Provider>
  );
}

function BookingModal({ initialClinic, onClose }) {
  const { clinics, contact, profile } = usePortfolio();
  const open = clinics.filter((c) => c.acceptingAppointments !== false);
  const [form, setForm] = useState({ ...EMPTY, clinic: initialClinic || (open.length === 1 ? open[0]._id : '') });
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null); // { whatsapp, popupBlocked, saved, saveError }
  const [saving, setSaving] = useState(false);

  const clinic = clinics.find((c) => c._id === form.clinic);
  const waNumber = clinic?.whatsapp || contact.whatsapp;
  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (form.website) return; // bot
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`book-${Object.keys(found)[0]}`)?.focus();
      return;
    }

    const lines = [
      `Appointment request – ${profile.name}`,
      `Patient name: ${form.name.trim()}`,
      `Mobile: ${form.phone.trim()}`,
      form.email && `Email: ${form.email.trim()}`,
      `Clinic: ${clinic.name}`,
      `Preferred date: ${prettyDate(form.date)}`,
      `Preferred time: ${form.time}`,
      `Reason: ${form.reason.trim()}`,
      '',
      'Sent from the website. Please let me know if this slot is available.',
    ].filter((l) => l !== false && l !== undefined);
    const wa = whatsappUrl(waNumber, lines.join('\n'));

    // Open WhatsApp synchronously (inside the click) so browsers don't block the new tab.
    const win = wa ? window.open(wa, '_blank', 'noopener,noreferrer') : null;
    const popupBlocked = Boolean(wa) && !win;

    setSaving(true);
    let saved = false;
    let saveError = '';
    try {
      await submitEnquiry({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        enquiryType: 'appointment',
        preferredContact: 'whatsapp',
        clinic: form.clinic,
        preferredDate: form.date,
        preferredTime: form.time,
        message: form.reason.trim(),
        consent: 'true',
      });
      saved = true;
    } catch (err) {
      saveError = getErrorMessage(err);
    }
    setSaving(false);
    setResult({ whatsapp: wa, popupBlocked, saved, saveError });
  };

  const inputCls = (err) =>
    cn(
      'h-10 w-full rounded-xl border bg-white dark:bg-surface px-3 text-sm text-ink dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none',
      err ? 'border-red-400' : 'border-slate-200 dark:border-white/10'
    );
  const Err = ({ k }) => (errors[k] ? <p id={`book-${k}-err`} className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{errors[k]}</p> : null);
  const aria = (k) => ({ id: `book-${k}`, 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `book-${k}-err` : undefined });

  return (
    <Modal open onClose={onClose} locked={saving} title={result ? 'Almost done' : 'Book an appointment'} description={result ? null : 'Send your request to the clinic on WhatsApp.'} size="md">
      {result ? (
        <div className="space-y-4 text-sm">
          {result.whatsapp ? (
            <div className="flex gap-3 rounded-2xl border border-accent-200 dark:border-accent-500/30 bg-accent-50 dark:bg-accent-500/15 p-4 text-accent-900 dark:text-accent-100">
              <CircleCheck className="mt-0.5 size-5 shrink-0 text-accent-600" aria-hidden="true" />
              <div>
                <p className="font-semibold">Your request is ready in WhatsApp.</p>
                <p className="mt-1">Press <strong>Send</strong> in WhatsApp. The clinic will reply to confirm a time – the appointment is not booked until they confirm.</p>
              </div>
            </div>
          ) : (
            <div className="flex gap-3 rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-4 text-amber-900 dark:text-amber-100">
              <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
              <p>WhatsApp booking is not set up for this clinic. {result.saved ? 'Your request was sent to the clinic team, who will contact you.' : 'Please call the clinic.'}</p>
            </div>
          )}
          {result.popupBlocked && (
            <Button href={result.whatsapp} variant="accent" iconLeft={ExternalLink} className="w-full">
              Open WhatsApp
            </Button>
          )}
          {result.saved && result.whatsapp && <p className="text-slate-500 dark:text-slate-400">A copy of your request was also sent to the clinic’s website inbox.</p>}
          {!result.saved && (
            <p className="flex gap-2 text-slate-500 dark:text-slate-400">
              <TriangleAlert className="size-4 shrink-0 text-amber-500" aria-hidden="true" /> The website copy could not be saved ({result.saveError}).
            </p>
          )}
          {contact.phones?.[0] && (
            <p className="text-slate-500 dark:text-slate-400">
              Need help? Call{' '}
              <a className="font-semibold text-brand-700 dark:text-brand-300 hover:underline" href={telHref(contact.phones[0].tel)}>
                {contact.phones[0].display || displayPhone(contact.phones[0].tel)}
              </a>
              .
            </p>
          )}
          <div className="flex justify-end">
            <Button onClick={onClose}>Close</Button>
          </div>
        </div>
      ) : open.length === 0 ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">Online requests are paused at the moment. Please call the clinic to book.</p>
      ) : (
        <form onSubmit={onSubmit} noValidate className="grid gap-3.5 sm:grid-cols-2">
          <input type="text" name="website" value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <div>
            <label htmlFor="book-name" className="text-[13px] font-semibold text-ink dark:text-white">Patient name</label>
            <input {...aria('name')} className={cn(inputCls(errors.name), 'mt-1')} value={form.name} onChange={set('name')} autoComplete="name" maxLength={80} />
            <Err k="name" />
          </div>
          <div>
            <label htmlFor="book-phone" className="text-[13px] font-semibold text-ink dark:text-white">Mobile number</label>
            <input {...aria('phone')} className={cn(inputCls(errors.phone), 'mt-1')} value={form.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" maxLength={16} placeholder="10-digit mobile" />
            <Err k="phone" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="book-email" className="text-[13px] font-semibold text-ink dark:text-white">
              Email <span className="font-normal text-slate-400">(optional)</span>
            </label>
            <input {...aria('email')} type="email" className={cn(inputCls(errors.email), 'mt-1')} value={form.email} onChange={set('email')} autoComplete="email" maxLength={120} />
            <Err k="email" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="book-clinic" className="text-[13px] font-semibold text-ink dark:text-white">Clinic</label>
            <select {...aria('clinic')} className={cn(inputCls(errors.clinic), 'mt-1')} value={form.clinic} onChange={set('clinic')}>
              <option value="">Choose a clinic…</option>
              {open.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            {clinic && (clinic.days || clinic.hours) && (
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Consultation: {[clinic.days, clinic.hours].filter(Boolean).join(' · ')}
              </p>
            )}
            <Err k="clinic" />
          </div>
          <div>
            <label htmlFor="book-date" className="text-[13px] font-semibold text-ink dark:text-white">Preferred date</label>
            <input {...aria('date')} type="date" min={today()} className={cn(inputCls(errors.date), 'mt-1')} value={form.date} onChange={set('date')} />
            <Err k="date" />
          </div>
          <div>
            <label htmlFor="book-time" className="text-[13px] font-semibold text-ink dark:text-white">Preferred time</label>
            <select {...aria('time')} className={cn(inputCls(errors.time), 'mt-1')} value={form.time} onChange={set('time')}>
              <option value="">Choose…</option>
              {TIMES.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <Err k="time" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="book-reason" className="text-[13px] font-semibold text-ink dark:text-white">Reason for consultation</label>
            <textarea {...aria('reason')} rows={3} maxLength={600} className={cn(inputCls(errors.reason), 'mt-1 h-auto py-2')} value={form.reason} onChange={set('reason')} placeholder="e.g. Lower back pain for 3 weeks" />
            <p className="mt-1 flex justify-between text-xs text-slate-400">
              <span>Please don’t share reports or detailed medical history here.</span>
              <span>{form.reason.length}/600</span>
            </p>
            <Err k="reason" />
          </div>
          <label className="flex gap-2.5 text-xs text-slate-600 dark:text-slate-300 sm:col-span-2">
            <input id="book-consent" type="checkbox" checked={form.consent} onChange={set('consent')} className="mt-0.5 size-4 rounded accent-brand-600" aria-invalid={Boolean(errors.consent)} />
            <span>I agree that the clinic may contact me on this number about my appointment request.</span>
          </label>
          {errors.consent && <p className="-mt-2 text-xs font-medium text-red-600 dark:text-red-400 sm:col-span-2">{errors.consent}</p>}
          <p className="flex gap-2 rounded-xl bg-slate-50 dark:bg-white/5 p-3 text-xs text-slate-500 dark:text-slate-400 sm:col-span-2">
            <Phone className="size-4 shrink-0 text-red-500" aria-hidden="true" />
            This is a request, not a confirmed booking. In an emergency, call 108 or go to the nearest hospital.
          </p>
          <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
            <Button variant="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" variant="accent" iconLeft={waNumber ? undefined : CalendarCheck} disabled={saving}>
              {waNumber && <SocialIcon id="whatsapp" className="size-4" />}
              {saving ? 'Sending…' : waNumber ? 'Continue on WhatsApp' : 'Send request'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
