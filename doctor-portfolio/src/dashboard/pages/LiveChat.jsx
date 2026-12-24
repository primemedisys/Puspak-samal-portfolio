import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, Bot, Info, LoaderCircle, MessageSquarePlus, MessagesSquare, Phone, Search, Send, Siren, Square, UserRound } from 'lucide-react';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, Field, Skeleton, inputClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import { endConversation, getConversation, listConversations, sendChatMessage, setAttention, startConversation } from '../../services/chatService';
import { listPatients } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

const time = (iso) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

const URGENCY_STYLE = {
  emergency: 'bg-red-600 text-white',
  urgent: 'bg-amber-500 text-white',
};

function NewConversation({ open, onClose, onStarted }) {
  const toast = useToast();
  const [mode, setMode] = useState('patient');
  const [search, setSearch] = useState('');
  const term = useDebouncedValue(search);
  const results = useApi(() => (term.trim().length >= 2 ? listPatients({ search: term, limit: 6 }) : Promise.resolve(null)), [term]);
  const [picked, setPicked] = useState(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMode('patient');
      setSearch('');
      setPicked(null);
      setName('');
      setPhone('');
    }
  }, [open]);

  const start = async () => {
    setBusy(true);
    try {
      const c = await startConversation(mode === 'patient' ? { patientId: picked._id } : { name: name.trim() || undefined, phone });
      onStarted(c);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err, 'The conversation could not be started.'));
    } finally {
      setBusy(false);
    }
  };

  const ready = mode === 'patient' ? Boolean(picked) : /\d{10}/.test(phone.replace(/\D/g, ''));

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={busy}
      size="sm"
      title="New conversation"
      description="The AI assistant greets the patient first."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={start} disabled={!ready || busy} iconLeft={busy ? LoaderCircle : MessageSquarePlus} className={cn(busy && '[&_svg]:animate-spin')}>
            Start
          </Button>
        </>
      }
    >
      <div className="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5" role="tablist">
        {[
          ['patient', 'Existing patient'],
          ['phone', 'Phone number'],
        ].map(([v, l]) => (
          <button key={v} type="button" role="tab" aria-selected={mode === v} onClick={() => setMode(v)} className={cn('rounded-lg py-2 text-sm font-semibold', mode === v ? 'bg-white text-ink shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500')}>
            {l}
          </button>
        ))}
      </div>
      {mode === 'patient' ? (
        <div>
          <Field label="Find patient" htmlFor="nc-search">
            <input id="nc-search" className={inputClass()} value={search} onChange={(e) => { setSearch(e.target.value); setPicked(null); }} placeholder="Name, patient ID or phone" />
          </Field>
          <ul className="mt-3 space-y-1.5">
            {(results.data?.items || []).map((p) => (
              <li key={p._id}>
                <button
                  type="button"
                  onClick={() => setPicked(p)}
                  className={cn('flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-sm', picked?._id === p._id ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10' : 'border-slate-200 hover:border-brand-300 dark:border-white/10')}
                >
                  <span>
                    <span className="block font-semibold text-ink dark:text-white">{p.name}</span>
                    <span className="text-xs text-slate-500">
                      {p.patientCode} · {formatPhone(p.phone)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {term.trim().length >= 2 && results.data?.items.length === 0 && <li className="text-sm text-slate-500">No matching patients.</li>}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <Field label="Name" optional htmlFor="nc-name">
            <input id="nc-name" className={inputClass()} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          </Field>
          <Field label="Mobile number" htmlFor="nc-phone">
            <input id="nc-phone" type="tel" className={inputClass()} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="98765 43210" />
          </Field>
        </div>
      )}
    </Modal>
  );
}

function Bubble({ m }) {
  if (m.role === 'system') {
    return <p className="mx-auto max-w-md rounded-full bg-slate-100 px-3 py-1 text-center text-xs text-slate-600 dark:bg-white/5 dark:text-slate-400">{m.text}</p>;
  }
  const ai = m.role === 'ai';
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn('flex', ai ? 'justify-start' : 'justify-end')}>
      <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[70%]', ai ? 'rounded-bl-md bg-white text-ink ring-1 ring-slate-200 dark:bg-slate-800 dark:text-white dark:ring-white/10' : 'rounded-br-md bg-brand-600 text-white')}>
        <p className="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold opacity-70">
          {ai ? <Bot className="size-3" aria-hidden="true" /> : <UserRound className="size-3" aria-hidden="true" />}
          {ai ? 'AI assistant' : `Patient${m.sentBy?.name ? ` · typed by ${m.sentBy.name}` : ''}`}
          <span className="font-normal">· {time(m.at)}</span>
        </p>
        <p className="whitespace-pre-line">{m.text}</p>
        {ai && (m.urgency === 'emergency' || m.urgency === 'urgent' || m.action === 'transfer') && (
          <p className={cn('mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold', URGENCY_STYLE[m.urgency] || 'bg-red-600 text-white')}>
            <Siren className="size-3" aria-hidden="true" /> {m.action === 'transfer' ? 'AI requested transfer to doctor' : `${m.urgency} flagged`}
          </p>
        )}
      </div>
    </motion.div>
  );
}

export default function LiveChat() {
  usePageTitle('Live Chat');
  const { user } = useAuth();
  const base = homeFor(user.role);
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('c');
  const [status, setStatus] = useState('active');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const list = useApi(() => listConversations({ status, search }), [status, search]);
  const thread = useApi(() => (selectedId ? getConversation(selectedId) : Promise.resolve(null)), [selectedId]);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [newOpen, setNewOpen] = useState(false);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const endRef = useRef(null);
  const inputRef = useRef(null);

  const conv = thread.data;
  const service = list.data?.service;
  const unavailable = service && (!service.configured || service.chatSupported === false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [conv?.messages?.length, sending]);

  const select = (id) => setParams(id ? { c: id } : {}, { replace: false });

  const send = async (e) => {
    e?.preventDefault();
    const value = text.trim();
    if (!value || sending || !conv) return;
    setSending(true);
    setText('');
    try {
      const res = await sendChatMessage(conv._id, value);
      // The server returns ids; show the typist's name straight away (same as after a reload).
      const added = res.messages.map((m) => (m.role === 'patient' ? { ...m, sentBy: { _id: user._id, name: user.name } } : m));
      thread.setData((c) => ({ ...c, messages: [...c.messages, ...added], urgency: res.urgency, needsAttention: res.needsAttention }));
      if (res.needsAttention && !conv.needsAttention) toast.error('The AI flagged this conversation as needing urgent attention.');
      list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'The message could not be delivered.'));
      thread.reload(); // shows the "not delivered" note saved by the server
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const onKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) send(e);
  };

  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Live chat</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">Conversations with the clinic’s AI assistant, held on a patient’s behalf.</p>
        </div>
        <Button iconLeft={MessageSquarePlus} onClick={() => setNewOpen(true)} disabled={unavailable}>
          New conversation
        </Button>
      </div>

      <div className="mb-4 flex gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-sm text-brand-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
        <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>
          {unavailable ? (
            <strong>{!service.configured ? 'The AI service is not connected yet, so conversations cannot be started. ' : 'The connected AI service does not provide its chat endpoint. '}</strong>
          ) : null}
          Type what the patient says (for example, a patient at the desk or on the phone) and the AI assistant replies – the same assistant that answers
          phone calls. Direct messaging to patients by WhatsApp or SMS is not available: the AI service has no messaging channel.
        </p>
      </div>

      <div className="grid gap-4 lg:h-[calc(100dvh-17rem)] lg:min-h-[540px] lg:grid-cols-[340px_1fr]">
        {/* Conversation list */}
        <section className={cn('card flex min-h-0 flex-col overflow-hidden', selectedId && 'hidden lg:flex')} aria-label="Conversations">
          <div className="space-y-3 border-b border-slate-100 p-3 dark:border-white/10">
            <label className="relative block">
              <span className="sr-only">Search conversations</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name or phone" type="search" className={cn(inputClass(), '!h-10 pl-9')} />
            </label>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5" role="tablist" aria-label="Status">
              {[
                ['active', 'Active'],
                ['ended', 'Ended'],
                ['', 'All'],
              ].map(([v, l]) => (
                <button key={l} type="button" role="tab" aria-selected={status === v} onClick={() => setStatus(v)} className={cn('rounded-lg py-1.5 text-xs font-semibold', status === v ? 'bg-white text-ink shadow-sm dark:bg-slate-800 dark:text-white' : 'text-slate-500')}>
                  {l}
                </button>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {list.error ? (
              <ErrorState message={list.error} onRetry={list.reload} />
            ) : list.loading && !list.data ? (
              <div className="space-y-2 p-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full" />
                ))}
              </div>
            ) : list.data.items.length === 0 ? (
              <EmptyState icon={MessagesSquare} title="No conversations" text={status === 'active' ? 'Start a new conversation with the AI assistant.' : undefined} />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {list.data.items.map((c) => (
                  <li key={c._id}>
                    <button
                      type="button"
                      onClick={() => select(c._id)}
                      aria-current={selectedId === c._id}
                      className={cn('w-full px-4 py-3 text-left transition-colors hover:bg-slate-50 dark:hover:bg-white/[0.03]', selectedId === c._id && 'bg-brand-50 dark:bg-brand-500/10')}
                    >
                      <span className="flex items-center gap-2">
                        <span className="truncate font-semibold text-ink dark:text-white">{c.patientName}</span>
                        {c.source === 'website' && <span className="shrink-0 rounded-full bg-brand-50 px-1.5 py-px text-[10px] font-bold text-brand-700 uppercase dark:bg-brand-500/10 dark:text-brand-200">Website</span>}
                        {c.needsAttention && <Siren className="size-4 shrink-0 text-red-600" aria-label="Needs attention" />}
                        <span className="ml-auto shrink-0 text-[11px] text-slate-500">{formatDateTime(c.lastMessageAt)}</span>
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-slate-500">
                        {c.status === 'ended' ? 'Ended · ' : ''}
                        {c.messages?.[0]?.text}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Thread */}
        <section className={cn('card flex min-h-[520px] flex-col overflow-hidden lg:min-h-0', !selectedId && 'hidden lg:flex')} aria-label="Conversation">
          {!selectedId ? (
            <div className="grid flex-1 place-items-center">
              <EmptyState icon={MessagesSquare} title="Select a conversation" text="Or start a new one with the AI assistant." />
            </div>
          ) : thread.error ? (
            <ErrorState message={thread.error} onRetry={thread.reload} />
          ) : !conv ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-16 w-2/3" />
              <Skeleton className="ml-auto h-12 w-1/2" />
            </div>
          ) : (
            <>
              <header className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-4 py-3 dark:border-white/10">
                <button type="button" onClick={() => select(null)} className="grid size-9 place-items-center rounded-lg hover:bg-slate-100 lg:hidden dark:hover:bg-white/5" aria-label="Back to conversations">
                  <ArrowLeft className="size-5" />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink dark:text-white">
                    {conv.patient ? (
                      <Link to={`${base}/patients/${conv.patient._id}`} className="hover:text-brand-700 dark:hover:text-brand-300">
                        {conv.patientName}
                      </Link>
                    ) : (
                      conv.patientName
                    )}
                  </p>
                  <p className="text-xs text-slate-500">
                    {formatPhone(conv.phone)}
                    {conv.patient && ` · ${conv.patient.patientCode}`} · started {formatDateTime(conv.createdAt)}
                    {conv.startedBy && ` by ${conv.startedBy.name}`}
                    {conv.source === 'website' && ' by a website visitor'}
                  </p>
                </div>
                {conv.urgency && conv.urgency !== 'routine' && <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold capitalize', URGENCY_STYLE[conv.urgency])}>{conv.urgency}</span>}
                {conv.status === 'active' ? (
                  <Button size="sm" variant="secondary" iconLeft={Square} onClick={() => setConfirmEnd(true)}>
                    End
                  </Button>
                ) : (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">Ended</span>
                )}
              </header>

              {conv.needsAttention && (
                <div role="alert" className="flex flex-wrap items-center gap-3 bg-red-600 px-4 py-3 text-sm text-white">
                  <Siren className="size-5 shrink-0" aria-hidden="true" />
                  <p className="flex-1">
                    <strong>Needs attention:</strong> the AI flagged an emergency or asked to transfer to the doctor. Call the patient now.
                  </p>
                  <Button size="sm" variant="light" iconLeft={Phone} href={`tel:${conv.phone}`}>
                    {formatPhone(conv.phone)}
                  </Button>
                  <Button
                    size="sm"
                    variant="light"
                    onClick={async () => {
                      try {
                        await setAttention(conv._id, false);
                        thread.setData((c) => ({ ...c, needsAttention: false }));
                        list.reload();
                      } catch (err) {
                        toast.error(getErrorMessage(err));
                      }
                    }}
                  >
                    Acknowledge
                  </Button>
                </div>
              )}

              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4 dark:bg-night/40" aria-live="polite">
                {conv.messages.map((m, i) => (
                  <Bubble key={i} m={m} />
                ))}
                <AnimatePresence>
                  {sending && (
                    <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-white/10">
                      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" /> AI assistant is replying…
                    </motion.p>
                  )}
                </AnimatePresence>
                {conv.summary && (
                  <div className="rounded-2xl bg-brand-50 p-4 text-sm text-brand-900 dark:bg-brand-500/10 dark:text-brand-100">
                    <p className="font-semibold">Summary saved by the AI service</p>
                    <p className="mt-1 whitespace-pre-line">{conv.summary}</p>
                  </div>
                )}
                <div ref={endRef} />
              </div>

              {conv.status === 'active' && conv.source === 'website' && (
                <p className="border-t border-slate-100 p-3 text-center text-xs text-slate-500 dark:border-white/10">
                  A website visitor is chatting with the AI assistant. You can read this conversation; call them on {formatPhone(conv.phone)} if they need help.
                </p>
              )}
              {conv.status === 'active' && conv.source !== 'website' && (
                <form onSubmit={send} className="flex items-end gap-2 border-t border-slate-100 p-3 dark:border-white/10">
                  <label className="flex-1">
                    <span className="sr-only">Patient’s message</span>
                    <textarea
                      ref={inputRef}
                      rows={2}
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      onKeyDown={onKey}
                      maxLength={1000}
                      disabled={sending}
                      placeholder="Type what the patient says… (Enter to send, Shift+Enter for a new line)"
                      className="w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
                    />
                  </label>
                  <Button type="submit" iconLeft={sending ? LoaderCircle : Send} disabled={!text.trim() || sending} className={cn('h-11', sending && '[&_svg]:animate-spin')} aria-label="Send">
                    <span className="hidden sm:inline">Send</span>
                  </Button>
                </form>
              )}
            </>
          )}
        </section>
      </div>

      <NewConversation open={newOpen} onClose={() => setNewOpen(false)} onStarted={(c) => { setStatus('active'); list.reload(); select(c._id); }} />
      <ConfirmDialog
        open={confirmEnd}
        tone="brand"
        title="End this conversation?"
        message="The AI service saves a summary and alerts the doctor if the conversation needs attention."
        confirmLabel="End conversation"
        onClose={() => setConfirmEnd(false)}
        onConfirm={async () => {
          try {
            const res = await endConversation(conv._id);
            toast.success(res.message);
            thread.reload();
            list.reload();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
          setConfirmEnd(false);
        }}
      />
    </div>
  );
}
