import { useEffect, useMemo, useState } from 'react';
import { BookOpen, BrainCircuit, Info, LoaderCircle, Pencil, Plus, Save, Search, Send, Trash2 } from 'lucide-react';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, Field, FilterSelect, PageTitle, Panel, Skeleton, inputClass, textareaClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import { createKnowledge, deleteKnowledge, listKnowledge, syncAllKnowledge, syncKnowledgeItem, updateKnowledge } from '../../services/aiService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { cn, formatDateTime } from '../../utils/cn';

const ANSWER_LIMIT = 5000;
const blank = { topic: '', category: '', question: '', answer: '' };

// Prompts the doctor can use when writing about a treatment (from the project brief).
const SUGGESTED_QUESTIONS = [
  'What is {topic}?',
  'Why is {topic} needed?',
  'How is the procedure performed?',
  'What is the recovery process?',
  'What precautions should patients follow?',
];

function Editor({ open, item, categories, topics, onClose, onSaved }) {
  const toast = useToast();
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setValues(item ? { topic: item.topic, category: item.category || '', question: item.question, answer: item.answer } : blank);
      setErrors({});
    }
  }, [open, item]);

  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    if (errors[k]) setErrors((er) => ({ ...er, [k]: undefined }));
  };

  const save = async () => {
    const e = {};
    if (values.topic.trim().length < 2) e.topic = 'Enter a topic.';
    if (values.question.trim().length < 3) e.question = 'Enter the patient question.';
    if (values.answer.trim().length < 3) e.answer = 'Enter the answer.';
    setErrors(e);
    if (Object.keys(e).length) return;
    setSaving(true);
    try {
      const payload = { topic: values.topic.trim(), category: values.category.trim(), question: values.question.trim(), answer: values.answer.trim() };
      const res = item ? await updateKnowledge(item._id, payload) : await createKnowledge(payload);
      toast.success(res.message);
      onSaved();
      onClose();
    } catch (err) {
      const details = err?.response?.data?.details;
      if (Array.isArray(details)) setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const topicName = values.topic.trim() || 'this treatment';

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      variant="drawer"
      title={item ? 'Edit knowledge entry' : 'Add knowledge'}
      description="Doctor-approved information the AI agent may use when patients ask questions."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={save} disabled={saving} iconLeft={saving ? LoaderCircle : Save} className={cn(saving && '[&_svg]:animate-spin')}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Topic" error={errors.topic} htmlFor="kb-topic" hint="e.g. Knee Replacement">
          <input id="kb-topic" list="kb-topics" className={inputClass(errors.topic)} value={values.topic} onChange={set('topic')} maxLength={120} />
          <datalist id="kb-topics">
            {topics.map((t) => (
              <option key={t} value={t} />
            ))}
          </datalist>
        </Field>
        <Field label="Category" optional htmlFor="kb-cat" hint="Groups related topics, e.g. Joint replacement, Spine, Trauma.">
          <input id="kb-cat" list="kb-cats" className={inputClass()} value={values.category} onChange={set('category')} maxLength={60} />
          <datalist id="kb-cats">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <Field label="Patient question" error={errors.question} htmlFor="kb-q">
          <input id="kb-q" className={inputClass(errors.question)} value={values.question} onChange={set('question')} maxLength={300} />
        </Field>
        {!item && (
          <div className="flex flex-wrap gap-2" aria-label="Suggested questions">
            {SUGGESTED_QUESTIONS.map((q) => {
              const text = q.replace('{topic}', topicName.toLowerCase());
              return (
                <button key={q} type="button" onClick={() => setValues((v) => ({ ...v, question: text.charAt(0).toUpperCase() + text.slice(1) }))} className="rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600 hover:border-brand-300 hover:text-brand-700 dark:border-white/10 dark:text-slate-300">
                  {text.charAt(0).toUpperCase() + text.slice(1)}
                </button>
              );
            })}
          </div>
        )}
        <Field label="Answer" error={errors.answer} htmlFor="kb-a" hint={`${values.answer.length}/${ANSWER_LIMIT} characters. Write it the way it should be explained to a patient.`}>
          <textarea id="kb-a" rows={12} className={textareaClass(errors.answer)} value={values.answer} onChange={set('answer')} maxLength={ANSWER_LIMIT} />
        </Field>
        {item?.status === 'synced' && <p className="text-xs text-amber-700 dark:text-amber-300">Changing this entry marks it as a draft until it is sent to the AI service again.</p>}
      </div>
    </Modal>
  );
}

export default function AITraining() {
  usePageTitle('AI Training');
  const toast = useToast();
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const query = { search, category, status, limit: 100 };
  const { data, loading, error, reload } = useApi(() => listKnowledge(query), [JSON.stringify(query)]);
  const [editor, setEditor] = useState({ open: false, item: null });
  const [toDelete, setToDelete] = useState(null);
  const [forceDelete, setForceDelete] = useState(null); // { item, message }
  const [syncingId, setSyncingId] = useState(null);

  // Sending is possible only when the AI service is connected and has a knowledge endpoint.
  const sync = data?.sync;
  const canSync = Boolean(sync?.configured) && sync?.supported !== false;
  const syncHint = !sync
    ? ''
    : !sync.configured
      ? 'The AI service is not connected yet, so entries stay here as drafts.'
      : sync.supported === false
        ? 'The connected AI service does not have a knowledge endpoint yet, so entries stay here as drafts until the Python team adds it.'
        : 'Use “Send to AI” to give an entry to the voice agent. It is marked “Synced” only after the AI service confirms it.';

  const sendOne = async (item) => {
    setSyncingId(item._id);
    try {
      const res = await syncKnowledgeItem(item._id);
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingId(null);
      reload();
    }
  };

  const sendAll = async () => {
    setSyncingId('all');
    try {
      const res = await syncAllKnowledge();
      toast.success(res.message);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncingId(null);
      reload();
    }
  };

  const grouped = useMemo(() => {
    const map = new Map();
    (data?.items || []).forEach((i) => {
      if (!map.has(i.topic)) map.set(i.topic, []);
      map.get(i.topic).push(i);
    });
    return [...map.entries()];
  }, [data]);
  const topics = grouped.map(([t]) => t);

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle
        title="AI training"
        description="Educational content about orthopaedic treatments for the AI voice agent. Only the doctor can add or change it."
        actions={
          <>
            <Button
              variant="secondary"
              iconLeft={syncingId === 'all' ? LoaderCircle : Send}
              onClick={sendAll}
              disabled={!canSync || syncingId === 'all'}
              title={canSync ? 'Send every draft or failed entry' : syncHint}
              className={cn(syncingId === 'all' && '[&_svg]:animate-spin')}
            >
              Send all unsent
            </Button>
            <Button iconLeft={Plus} onClick={() => setEditor({ open: true, item: null })}>
              Add knowledge
            </Button>
          </>
        }
      />

      <div className="mb-6 flex gap-3 rounded-2xl border border-brand-100 bg-brand-50/70 p-4 text-sm text-brand-900 dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
        <Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
        <p>
          {syncHint || 'Checking the AI service…'} The agent never diagnoses or prescribes, whatever is written here.
        </p>
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row dark:border-white/10">
          <label className="relative block flex-1">
            <span className="sr-only">Search knowledge</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search topics, questions and answers"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
            />
          </label>
          <FilterSelect label="Category" value={category} onChange={setCategory} options={[{ value: '', label: 'All categories' }, ...(data?.categories || []).map((c) => ({ value: c, label: c }))]} className="sm:w-52" />
          <FilterSelect
            label="Status"
            value={status}
            onChange={setStatus}
            options={[
              { value: '', label: 'Any status' },
              { value: 'draft', label: 'Draft' },
              { value: 'submitted', label: 'Sent' },
              { value: 'synced', label: 'Synced' },
              { value: 'failed', label: 'Sync failed' },
            ]}
            className="sm:w-40"
          />
        </div>

        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-2xl" />
            ))}
          </div>
        ) : grouped.length === 0 ? (
          <EmptyState
            icon={search || category || status ? Search : BrainCircuit}
            title={search || category || status ? 'No entries match' : 'No knowledge added yet'}
            text={search || category || status ? 'Try different filters.' : 'Start with a common treatment, e.g. Knee Replacement: what it is, why it’s needed, recovery and precautions.'}
            action={
              !(search || category || status) && (
                <Button size="sm" iconLeft={Plus} onClick={() => setEditor({ open: true, item: null })}>
                  Add the first topic
                </Button>
              )
            }
          />
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-white/10">
            {grouped.map(([topic, items]) => (
              <section key={topic} className="p-5" aria-labelledby={`t-${topic}`}>
                <h2 id={`t-${topic}`} className="flex items-center gap-2 text-base font-bold">
                  <BookOpen className="size-4 text-brand-600 dark:text-brand-400" aria-hidden="true" /> {topic}
                  {items[0].category && <span className="text-xs font-medium text-slate-500">· {items[0].category}</span>}
                </h2>
                <ul className="mt-3 space-y-3">
                  {items.map((i) => (
                    <li key={i._id} className="group rounded-2xl border border-slate-200 p-4 dark:border-white/10">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <p className="font-semibold text-ink dark:text-white">{i.question}</p>
                        <div className="flex items-center gap-1">
                          <StatusBadge kind="knowledge" status={i.status} />
                          {['draft', 'failed'].includes(i.status) && (
                            <Button
                              size="sm"
                              variant="ghost"
                              iconLeft={syncingId === i._id ? LoaderCircle : Send}
                              disabled={!canSync || Boolean(syncingId)}
                              title={canSync ? 'Send to the AI agent' : syncHint}
                              onClick={() => sendOne(i)}
                              className={cn(syncingId === i._id && '[&_svg]:animate-spin')}
                            >
                              Send to AI
                            </Button>
                          )}
                          <button type="button" onClick={() => setEditor({ open: true, item: i })} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5" aria-label={`Edit: ${i.question}`}>
                            <Pencil className="size-4" />
                          </button>
                          <button type="button" onClick={() => setToDelete(i)} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10" aria-label={`Delete: ${i.question}`}>
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 line-clamp-4 text-sm whitespace-pre-line text-slate-600 dark:text-slate-400">{i.answer}</p>
                      <p className="mt-2 text-xs text-slate-400">
                        Updated {formatDateTime(i.updatedAt)}
                        {i.updatedBy && ` by ${i.updatedBy.name}`}
                        {i.syncError && <span className="text-red-500"> · {i.syncError}</span>}
                      </p>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </Panel>

      <Editor open={editor.open} item={editor.item} categories={data?.categories || []} topics={topics} onClose={() => setEditor({ open: false, item: null })} onSaved={reload} />
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this entry?"
        message={toDelete ? `“${toDelete.question}” will be removed.` : ''}
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          try {
            const res = await deleteKnowledge(toDelete._id);
            toast.success(res.message);
            reload();
          } catch (err) {
            // Entry is in the AI agent and could not be removed there – ask before deleting it here only.
            if (err?.response?.data?.code === 'AI_DELETE_FAILED') setForceDelete({ item: toDelete, message: getErrorMessage(err) });
            else toast.error(getErrorMessage(err));
          }
          setToDelete(null);
        }}
      />
      <ConfirmDialog
        open={Boolean(forceDelete)}
        title="Delete here only?"
        message={forceDelete ? `${forceDelete.message} You can delete it from this dashboard anyway, but the AI agent may keep using it until it is removed there.` : ''}
        confirmLabel="Delete here only"
        onClose={() => setForceDelete(null)}
        onConfirm={async () => {
          try {
            const res = await deleteKnowledge(forceDelete.item._id, { force: true });
            toast.success(res.message);
            reload();
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
          setForceDelete(null);
        }}
      />
    </div>
  );
}
