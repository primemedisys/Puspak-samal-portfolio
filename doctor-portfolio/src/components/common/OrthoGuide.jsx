import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Phone, SendHorizontal } from 'lucide-react';
import { useBooking } from './BookingModal';
import { answer, TOPICS } from '../../data/orthoGuide';
import { HERO } from '../../data/heroContent';
import { telHref, whatsappUrl } from '../../utils/contact';
import SocialIcon from '../ui/SocialIcon';
import { cn } from '../../utils/cn';

const WELCOME = { role: 'bot', text: 'Hello! I’m the orthopaedic help guide. Ask about back, neck, knee, hip or injury problems, clinic timings or booking.' };
const CHIPS = TOPICS.filter((t) => t.chip).map((t) => t.chip);

/** Chat with the built-in guide. `history` is kept by the parent so closing the window does not clear it. */
export default function OrthoGuide({ history, setHistory, onClose }) {
  const { openBooking } = useBooking();
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const list = useRef(null);
  const timer = useRef(null);
  const messages = [WELCOME, ...history];
  const phone = HERO.contact.phones[0];

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [history, typing]);

  const ask = (question) => {
    const value = question.trim();
    if (!value || typing) return;
    setText('');
    setHistory((h) => [...h, { role: 'me', text: value }]);
    setTyping(true);
    timer.current = setTimeout(() => {
      setTyping(false);
      setHistory((h) => [...h, { role: 'bot', ...answer(value) }]);
    }, 450);
  };

  const action = 'inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 hover:border-brand-500 dark:border-white/10 dark:bg-surface dark:text-brand-300';

  return (
    <>
      <ol ref={list} className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain bg-slate-50/60 p-4 text-sm dark:bg-white/[0.02]" aria-live="polite">
        {messages.map((m, i) => (
          <li key={i} className={cn('flex flex-col gap-1.5', m.role === 'me' ? 'items-end' : 'items-start')}>
            <p
              className={cn(
                'max-w-[88%] rounded-2xl px-3.5 py-2 whitespace-pre-line',
                m.role === 'me' ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-700 dark:border-white/10 dark:bg-surface dark:text-slate-200',
                m.emergency && 'border-red-300 bg-red-50 font-medium text-red-800 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200'
              )}
            >
              {m.text}
            </p>
            {m.emergency && (
              <a href="tel:108" className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white">
                <Phone className="size-3.5" aria-hidden="true" /> Call 108
              </a>
            )}
            {(m.book || m.link) && (
              <div className="flex flex-wrap gap-1.5">
                {m.book && (
                  <button type="button" onClick={() => openBooking()} className={action}>
                    <CalendarCheck className="size-3.5" aria-hidden="true" /> Book appointment
                  </button>
                )}
                {m.link && (
                  <Link to={m.link} onClick={onClose} className={action}>
                    Read more
                  </Link>
                )}
              </div>
            )}
          </li>
        ))}
        {typing && (
          <li className="flex" aria-label="Typing">
            <span className="inline-flex gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 dark:border-white/10 dark:bg-surface">
              {[0, 1, 2].map((d) => (
                <span key={d} className="size-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 120}ms` }} />
              ))}
            </span>
          </li>
        )}
      </ol>
      <div className="scrollbar-none flex shrink-0 gap-1.5 overflow-x-auto border-t border-slate-200 px-3 pt-2.5 dark:border-white/10">
        {CHIPS.map((chip) => (
          <button key={chip} type="button" onClick={() => ask(chip)} className={cn(action, 'shrink-0')}>
            {chip}
          </button>
        ))}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          ask(text);
        }}
        className="flex items-center gap-2 p-3"
      >
        <label htmlFor="guide-input" className="sr-only">
          Your question
        </label>
        <input id="guide-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="Type your problem or question…" autoComplete="off" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-surface dark:text-white" />
        <a href={whatsappUrl(HERO.contact.whatsapp)} target="_blank" rel="noopener noreferrer" aria-label="Message on WhatsApp" className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25D366] text-white">
          <SocialIcon id="whatsapp" className="size-4" />
        </a>
        <a href={telHref(phone.tel)} aria-label={`Call ${phone.display}`} className="grid size-10 shrink-0 place-items-center rounded-full border border-slate-200 text-brand-700 dark:border-white/10 dark:text-brand-300">
          <Phone className="size-4" aria-hidden="true" />
        </a>
        <button type="submit" disabled={typing || !text.trim()} aria-label="Send" className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-50">
          <SendHorizontal className="size-4" aria-hidden="true" />
        </button>
      </form>
    </>
  );
}
