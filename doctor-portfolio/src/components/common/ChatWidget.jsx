import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, LoaderCircle, SendHorizontal, Siren, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { endChat, getChatStatus, sendChatMessage, startChat } from '../../services/publicChatService';
import { getErrorMessage } from '../../services/api';
import { displayPhone, telHref } from '../../utils/contact';
import OrthoGuide from './OrthoGuide';
import { cn } from '../../utils/cn';

const SUGGESTIONS = ['What are the clinic timings?', 'How do I book an appointment?', 'What services are offered?'];

/**
 * Website chat. When the clinic's AI service (Python, reached through Express) is connected, visitors chat
 * with it. Otherwise – including when the backend is stopped – the built-in orthopaedic guide answers.
 */
export default function ChatWidget({ open, onClose }) {
  const { contact } = usePortfolio();
  const [phase, setPhase] = useState('guide'); // guide | intro | chat | ended
  const [history, setHistory] = useState([]); // built-in guide conversation
  const checked = useRef(false);
  const [form, setForm] = useState({ name: '', phone: '', consent: false, website: '' });
  const [formError, setFormError] = useState('');
  const [session, setSession] = useState(null); // { id, token } – memory only
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [emergency, setEmergency] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const phone = contact.phones?.[0];

  // Switch to the AI assistant only if it is connected and the visitor has not started with the guide.
  useEffect(() => {
    if (!open || checked.current) return;
    checked.current = true;
    getChatStatus()
      .then((s) => s.available && setHistory((h) => (h.length || setPhase('intro'), h)))
      .catch(() => {});
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const begin = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) return setFormError('Please enter your name.');
    if (!/^(\+?91)?[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, ''))) return setFormError('Please enter a valid 10-digit mobile number.');
    if (!form.consent) return setFormError('Please agree before starting the chat.');
    setFormError('');
    setBusy(true);
    try {
      const res = await startChat({ name: form.name.trim(), phone: form.phone.trim(), consent: 'true', website: form.website || undefined });
      setSession({ id: res.id, token: res.token });
      setMessages([{ role: 'ai', text: res.reply }]);
      setPhase('chat');
      setTimeout(() => inputRef.current?.focus(), 50);
    } catch (err) {
      if (err.response?.data?.code === 'AI_UNAVAILABLE') setPhase('guide');
      else setFormError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const send = async (e, suggestion) => {
    e.preventDefault();
    const value = (suggestion || text).trim();
    if (!value || busy) return;
    setText('');
    setMessages((m) => [...m, { role: 'me', text: value }]);
    setBusy(true);
    try {
      const res = await sendChatMessage(session.id, session.token, value);
      setMessages((m) => [...m, { role: 'ai', text: res.reply }]);
      if (res.urgency === 'emergency' || res.action === 'transfer') setEmergency(true);
    } catch (err) {
      const code = err.response?.data?.code;
      setMessages((m) => [...m, { role: 'system', text: getErrorMessage(err) }]);
      if (code === 'ENDED' || code === 'NOT_FOUND' || code === 'TOO_LONG') setPhase('ended');
    } finally {
      setBusy(false);
    }
  };

  const finish = async () => {
    if (session) endChat(session.id, session.token).catch(() => {});
    setPhase('ended');
  };

  const restart = () => {
    setSession(null);
    setMessages([]);
    setEmergency(false);
    setPhase('intro');
  };

  const field = 'h-10 w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-surface px-3 text-sm text-ink dark:text-white placeholder:text-slate-400 focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.section
          role="dialog"
          aria-label="Chat with the clinic assistant"
          className="fixed right-3 bottom-[4.75rem] z-[60] flex h-[min(72dvh,540px)] w-[min(calc(100vw-1.5rem),370px)] flex-col overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-white/92 dark:bg-surface/92 shadow-2xl backdrop-blur-xl sm:right-5"
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          style={{ transformOrigin: 'bottom right' }}
        >
          <header className="flex items-center gap-3 bg-brand-700 px-4 py-3 text-white">
            <span className="grid size-9 place-items-center rounded-full bg-white/15">
              <Bot className="size-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1 leading-tight">
              <p className="text-sm font-semibold text-white">Clinic assistant</p>
              <p className="text-[11px] text-brand-100">{phase === 'guide' ? 'Automated help guide' : 'AI assistant'} · not a doctor</p>
            </div>
            {phase === 'chat' && (
              <button type="button" onClick={finish} className="rounded-full px-2.5 py-1 text-xs font-medium text-white/90 hover:bg-white/15">
                End chat
              </button>
            )}
            <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-full hover:bg-white/15" aria-label="Close chat">
              <X className="size-4" />
            </button>
          </header>

          {emergency && (
            <div className="flex gap-2 border-b border-red-100 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-4 py-2.5 text-xs text-red-800 dark:text-red-200" role="alert">
              <Siren className="size-4 shrink-0" aria-hidden="true" />
              <p>
                If this is an emergency, call <a className="font-semibold underline" href="tel:108">108</a>
                {phone && (
                  <>
                    {' '}or the clinic at <a className="font-semibold underline" href={telHref(phone.tel)}>{phone.display || displayPhone(phone.tel)}</a>
                  </>
                )}
                .
              </p>
            </div>
          )}

          {phase === 'guide' && <OrthoGuide history={history} setHistory={setHistory} onClose={onClose} />}

          {phase === 'intro' && (
            <form onSubmit={begin} noValidate className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 text-sm">
              <p className="rounded-2xl rounded-bl-md border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-slate-700 dark:text-slate-200">
                Welcome. Ask about spine, knee and joint care, clinical services, the doctor, or booking an appointment.
              </p>
              <input type="text" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="hidden" tabIndex={-1} autoComplete="off" aria-hidden="true" />
              <label className="text-[13px] font-semibold text-ink dark:text-white">
                Your name
                <input className={cn(field, 'mt-1 font-normal')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={80} autoComplete="name" />
              </label>
              <label className="text-[13px] font-semibold text-ink dark:text-white">
                Mobile number
                <input className={cn(field, 'mt-1 font-normal')} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} inputMode="tel" maxLength={16} autoComplete="tel" />
              </label>
              <label className="flex gap-2 text-xs text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={form.consent} onChange={(e) => setForm({ ...form, consent: e.target.checked })} className="mt-0.5 size-4 accent-brand-600" />
                <span>I agree that this chat and my number are shared with the clinic team so they can help me.</span>
              </label>
              {formError && <p className="text-xs font-medium text-red-600 dark:text-red-400" role="alert">{formError}</p>}
              <button type="submit" disabled={busy} className="mt-auto inline-flex h-10 items-center justify-center gap-2 rounded-full bg-brand-600 font-semibold text-white disabled:opacity-60">
                {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />} Start chat
              </button>
            </form>
          )}

          {(phase === 'chat' || phase === 'ended') && (
            <>
              <ol ref={listRef} className="flex-1 space-y-2.5 overflow-y-auto bg-slate-50/60 dark:bg-white/[0.02] p-4 text-sm" aria-live="polite">
                {messages.map((m, i) => (
                  <li key={i} className={cn('flex', m.role === 'me' ? 'justify-end' : 'justify-start')}>
                    <p
                      className={cn(
                        'max-w-[85%] rounded-2xl px-3.5 py-2 whitespace-pre-line',
                        m.role === 'me' && 'rounded-br-md bg-brand-600 text-white',
                        m.role === 'ai' && 'rounded-bl-md border border-slate-200 dark:border-white/10 bg-white dark:bg-surface text-slate-700 dark:text-slate-200',
                        m.role === 'system' && 'w-full max-w-full rounded-xl bg-amber-50 dark:bg-amber-500/10 text-center text-xs text-amber-800 dark:text-amber-200'
                      )}
                    >
                      {m.text}
                    </p>
                  </li>
                ))}
                {phase === 'chat' && messages.length === 1 && !busy && (
                  <li className="flex flex-wrap gap-2" aria-label="Suggested questions">
                    {SUGGESTIONS.map((q) => (
                      <button key={q} type="button" onClick={(e) => send(e, q)} className="rounded-full border border-brand-200 dark:border-brand-400/30 bg-white dark:bg-surface px-3 py-1.5 text-xs font-medium text-brand-700 dark:text-brand-300 hover:border-brand-400">
                        {q}
                      </button>
                    ))}
                  </li>
                )}
                {busy && (
                  <li className="flex">
                    <span className="inline-flex gap-1 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-surface px-3.5 py-3" aria-label="Assistant is typing">
                      {[0, 1, 2].map((d) => (
                        <span key={d} className="size-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${d * 120}ms` }} />
                      ))}
                    </span>
                  </li>
                )}
              </ol>
              {phase === 'chat' ? (
                <form onSubmit={send} className="flex items-center gap-2 border-t border-slate-200 dark:border-white/10 p-3">
                  <label htmlFor="chat-input" className="sr-only">Message</label>
                  <input id="chat-input" ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder="Type your question…" className={field} autoComplete="off" />
                  <button type="submit" disabled={busy || !text.trim()} className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-600 text-white disabled:opacity-50" aria-label="Send">
                    <SendHorizontal className="size-4" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center justify-between gap-2 border-t border-slate-200 dark:border-white/10 p-3 text-xs text-slate-500 dark:text-slate-400">
                  <span>This chat has ended.</span>
                  <button type="button" onClick={restart} className="rounded-full border border-slate-200 dark:border-white/10 px-3 py-1.5 font-medium text-brand-700 dark:text-brand-300 hover:border-brand-300">
                    Start a new chat
                  </button>
                </div>
              )}
            </>
          )}
          <p className="border-t border-slate-100 dark:border-white/10 px-4 py-2 text-center text-[10.5px] leading-snug text-slate-500 dark:text-slate-400">
            General information only – not a diagnosis. Please consult the doctor about your condition. Emergency: 108.
          </p>
        </motion.section>
      )}
    </AnimatePresence>,
    document.body
  );
}
