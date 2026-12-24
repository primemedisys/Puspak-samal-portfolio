import { useState } from 'react';
import { CircleCheck, Send } from 'lucide-react';
import { submitEnquiry } from '../../services/enquiryService';
import { getErrorMessage } from '../../services/api';
import Button from '../ui/Button';
import { cn } from '../../utils/cn';

const EMPTY = { name: '', phone: '', email: '', subject: '', message: '', consent: false, website: '' };

function validate(f) {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Please enter your name.';
  if (!/^(\+?91[\s-]?)?[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a valid 10-digit mobile number.';
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) e.email = 'Enter a valid email address or leave it empty.';
  if (f.subject.trim().length < 3) e.subject = 'Please add a short subject.';
  if (f.message.trim().length < 5) e.message = 'Please write a short message (at least 5 characters).';
  if (!f.consent) e.consent = 'Please agree so the clinic can reply to you.';
  return e;
}

/** Contact form → POST /api/v1/enquiries (shows in the staff dashboard). */
export default function EnquiryForm({ className }) {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  const set = (k) => (e) => {
    const v = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) {
      document.getElementById(`enq-${Object.keys(found)[0]}`)?.focus();
      return;
    }
    setStatus({ state: 'sending', message: '' });
    try {
      const res = await submitEnquiry({
        name: form.name.trim(),
        phone: form.phone.trim(),
        email: form.email.trim() || undefined,
        subject: form.subject.trim(),
        enquiryType: 'general',
        preferredContact: form.email ? 'email' : 'phone',
        message: form.message.trim(),
        consent: 'true',
        website: form.website || undefined,
      });
      setStatus({ state: 'sent', message: res.message || 'Thank you. Your message has been sent.' });
      setForm(EMPTY);
    } catch (err) {
      const details = err.response?.data?.details;
      if (details?.length) setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      setStatus({ state: 'error', message: getErrorMessage(err) });
    }
  };

  const input = (k) =>
    cn(
      'mt-1 w-full rounded-xl border bg-white dark:bg-surface px-3 text-sm text-ink dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none',
      errors[k] ? 'border-red-400' : 'border-slate-200 dark:border-white/10'
    );
  const props = (k) => ({ id: `enq-${k}`, value: form[k], onChange: set(k), 'aria-invalid': Boolean(errors[k]), 'aria-describedby': errors[k] ? `enq-${k}-err` : undefined });
  const Err = ({ k }) => (errors[k] ? <p id={`enq-${k}-err`} className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{errors[k]}</p> : null);
  const label = 'text-[13px] font-semibold text-ink dark:text-white';

  if (status.state === 'sent') {
    return (
      <div className={cn('card flex flex-col items-center gap-3 p-8 text-center', className)} role="status">
        <CircleCheck className="size-10 text-accent-500" aria-hidden="true" />
        <p className="font-semibold text-ink dark:text-white">{status.message}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">The clinic team will get back to you. For appointments, use “Book Appointment”.</p>
        <Button variant="secondary" size="sm" onClick={() => setStatus({ state: 'idle', message: '' })}>
          Send another message
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className={cn('card grid gap-3.5 p-5 sm:grid-cols-2', className)}>
      <input type="text" name="website" value={form.website} onChange={set('website')} tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      <div>
        <label htmlFor="enq-name" className={label}>Name</label>
        <input {...props('name')} className={cn(input('name'), 'h-10')} autoComplete="name" maxLength={80} />
        <Err k="name" />
      </div>
      <div>
        <label htmlFor="enq-phone" className={label}>Phone</label>
        <input {...props('phone')} className={cn(input('phone'), 'h-10')} inputMode="tel" autoComplete="tel" maxLength={16} />
        <Err k="phone" />
      </div>
      <div>
        <label htmlFor="enq-email" className={label}>
          Email <span className="font-normal text-slate-400">(optional)</span>
        </label>
        <input {...props('email')} type="email" className={cn(input('email'), 'h-10')} autoComplete="email" maxLength={120} />
        <Err k="email" />
      </div>
      <div>
        <label htmlFor="enq-subject" className={label}>Subject</label>
        <input {...props('subject')} className={cn(input('subject'), 'h-10')} maxLength={120} />
        <Err k="subject" />
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="enq-message" className={label}>Message</label>
        <textarea {...props('message')} rows={4} maxLength={600} className={cn(input('message'), 'py-2')} />
        <p className="mt-1 flex justify-between text-xs text-slate-400">
          <span>Please don’t include reports or diagnoses.</span>
          <span>{form.message.length}/600</span>
        </p>
        <Err k="message" />
      </div>
      <label className="flex gap-2.5 text-xs text-slate-600 dark:text-slate-300 sm:col-span-2">
        <input id="enq-consent" type="checkbox" checked={form.consent} onChange={set('consent')} className="mt-0.5 size-4 accent-brand-600" aria-invalid={Boolean(errors.consent)} />
        <span>I agree that the clinic may contact me about this message.</span>
      </label>
      {errors.consent && <p className="-mt-2 text-xs font-medium text-red-600 dark:text-red-400 sm:col-span-2">{errors.consent}</p>}
      {status.state === 'error' && (
        <p className="rounded-xl bg-red-50 dark:bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300 sm:col-span-2" role="alert">
          {status.message}
        </p>
      )}
      <div className="sm:col-span-2">
        <Button type="submit" iconLeft={Send} disabled={status.state === 'sending'}>
          {status.state === 'sending' ? 'Sending…' : 'Send message'}
        </Button>
      </div>
    </form>
  );
}
