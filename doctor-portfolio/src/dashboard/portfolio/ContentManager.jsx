import { useCallback, useMemo, useState } from 'react';
import { Eye, EyeOff, ExternalLink, ImageOff, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import Modal from '../../components/common/Modal';
import Button from '../../components/ui/Button';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, Field, FilterSelect, PageTitle, Panel, Skeleton, inputClass } from '../components/ui';
import { useToast } from '../../context/ToastContext';
import { createItem, deleteItem, listManaged, updateItem } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/api';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import { resolveMedia, youtubeIdFrom, youtubeThumb } from '../../config/media';
import { CONTENT_TYPES } from './contentTypes';
import { FieldInput, useEducationCategories } from './fields';
import { cn } from '../../utils/cn';

const toForm = (type, item) => {
  const base = { ...type.defaults };
  if (!item) return base;
  const form = { ...base };
  for (const f of type.fields) {
    let v = item[f.key];
    if (f.type === 'category') v = v?._id || v || '';
    if (f.type === 'date') v = v ? String(v).slice(0, 10) : '';
    if (f.type === 'rating') v = v ?? '';
    form[f.key] = v ?? form[f.key] ?? (['list', 'phones', 'faqs', 'images'].includes(f.type) ? [] : '');
  }
  return form;
};

const toPayload = (type, form, item) => {
  const out = {};
  for (const f of type.fields) {
    if (f.editOnly && !item) continue;
    let v = form[f.key];
    if (v === undefined) continue;
    if (f.key === 'slug' && item && v === item.slug) continue;
    if (f.type === 'images') v = v.filter(Boolean);
    if (f.type === 'rating' || f.type === 'date') v = v === '' ? null : v;
    if (f.type === 'category') v = v || null;
    out[f.key] = v;
  }
  return out;
};

function Thumb({ type, item }) {
  const ref = type.imageKey ? item[type.imageKey] : null;
  const yt = type.path === '/testimonial-videos' ? youtubeIdFrom(item.videoUrl) : null;
  const url = resolveMedia(ref) || (yt ? youtubeThumb(yt) : null);
  if (type.imageKey === null) return null;
  return url ? (
    <img src={url} alt="" loading="lazy" className="size-12 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-400 dark:bg-white/5">
      <ImageOff className="size-4" aria-hidden="true" />
    </span>
  );
}

/** List + add/edit/publish/delete for one Portfolio content type (see contentTypes.js). */
export default function ContentManager({ typeKey }) {
  const type = CONTENT_TYPES[typeKey];
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [group, setGroup] = useState('');
  const q = useDebouncedValue(search);
  const needsCategories = type.fields.some((f) => f.type === 'category');
  const categories = useEducationCategories();

  const { data, loading, error, reload } = useApi(
    () => listManaged(type.path, { search: q || undefined, status: status || undefined, group: group || undefined, limit: 200 }),
    [type.path, q, status, group]
  );

  const [editing, setEditing] = useState(null); // { item } – item null = new
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);

  const open = (item) => {
    setEditing({ item });
    setForm(toForm(type, item));
    setErrors({});
  };
  const close = useCallback(() => setEditing(null), []);
  const setValue = useCallback((key, v) => {
    setForm((f) => ({ ...f, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }, []);

  const save = async (e) => {
    e?.preventDefault();
    const missing = type.fields.find((f) => f.required && !(Array.isArray(form[f.key]) ? form[f.key].length : String(form[f.key] ?? '').trim()));
    if (missing) {
      setErrors({ [missing.key]: `${missing.label} is required.` });
      document.getElementById(`f-${missing.key}`)?.focus();
      return;
    }
    setSaving(true);
    try {
      const payload = toPayload(type, form, editing.item);
      const res = editing.item ? await updateItem(type.path, editing.item._id, payload) : await createItem(type.path, payload);
      toast.success(res.message);
      setEditing(null);
      reload();
    } catch (err) {
      const details = err.response?.data?.details;
      if (details?.length) setErrors(Object.fromEntries(details.map((d) => [d.field.split(/[.[]/)[0], d.message])));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (item) => {
    try {
      const next = item.status === 'published' ? 'draft' : 'published';
      await updateItem(type.path, item._id, { status: next });
      toast.success(next === 'published' ? 'Published – now visible on the website.' : 'Moved to drafts – hidden from the website.');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const remove = async () => {
    try {
      const res = await deleteItem(type.path, removing._id);
      toast.success(res.message);
      setRemoving(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setRemoving(null);
    }
  };

  const items = data?.items || [];
  const counts = data?.counts;
  const fields = useMemo(() => type.fields.filter((f) => !(f.editOnly && !editing?.item)), [type.fields, editing]);

  return (
    <>
      <PageTitle
        title={type.title}
        description={type.description}
        actions={
          <Button iconLeft={Plus} onClick={() => open(null)}>
            Add {type.singular}
          </Button>
        }
      />

      <Panel
        title={counts ? `${counts.published} published · ${counts.draft} draft` : 'Items'}
        actions={
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <label className="relative min-w-[12rem] flex-1">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className={cn(inputClass(), 'h-10 pl-9')} />
            </label>
            {type.filter && <FilterSelect label={type.filter.label} value={group} onChange={setGroup} options={type.filter.options} />}
            <FilterSelect
              label="Status"
              value={status}
              onChange={setStatus}
              options={[
                { value: '', label: 'All statuses' },
                { value: 'published', label: 'Published' },
                { value: 'draft', label: 'Drafts' },
              ]}
            />
          </div>
        }
      >
        {error ? (
          <ErrorState message={error} onRetry={reload} />
        ) : loading && !data ? (
          <div className="space-y-3 p-5">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            title={q || status ? 'Nothing matches these filters.' : `No ${type.title.toLowerCase()} yet.`}
            text={q || status ? 'Try another search.' : `Add the first ${type.singular} – it stays a draft until you publish it.`}
            action={
              !q &&
              !status && (
                <Button size="sm" iconLeft={Plus} onClick={() => open(null)}>
                  Add {type.singular}
                </Button>
              )
            }
          />
        ) : (
          <ul className="divide-y divide-slate-100 dark:divide-white/10">
            {items.map((item) => (
              <li key={item._id} className="flex flex-wrap items-center gap-3 px-5 py-3 sm:flex-nowrap">
                <Thumb type={type} item={item} />
                <div className="min-w-0 flex-1">
                  <button type="button" onClick={() => open(item)} className="block max-w-full truncate text-left font-semibold text-ink hover:text-brand-700 dark:text-white">
                    {item[type.titleKey]}
                  </button>
                  <p className="truncate text-xs text-slate-500">{type.meta?.(item)}</p>
                </div>
                <StatusBadge kind="content" status={item.status} />
                <span className="hidden w-14 text-center text-xs text-slate-400 md:block" title="Display order">
                  #{item.displayOrder ?? 0}
                </span>
                <div className="flex gap-1">
                  {item.status === 'published' && type.publicUrl && (
                    <a href={type.publicUrl(item)} target="_blank" rel="noopener noreferrer" className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:hover:bg-white/5" aria-label="View on website" title="View on website">
                      <ExternalLink className="size-4" />
                    </a>
                  )}
                  <button type="button" onClick={() => togglePublish(item)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:hover:bg-white/5" aria-label={item.status === 'published' ? 'Unpublish' : 'Publish'} title={item.status === 'published' ? 'Unpublish' : 'Publish'}>
                    {item.status === 'published' ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                  <button type="button" onClick={() => open(item)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-brand-700 dark:hover:bg-white/5" aria-label="Edit" title="Edit">
                    <Pencil className="size-4" />
                  </button>
                  <button type="button" onClick={() => setRemoving(item)} className="grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10" aria-label="Delete" title="Delete">
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Modal
        open={Boolean(editing)}
        onClose={close}
        locked={saving}
        variant="drawer"
        title={editing?.item ? `Edit ${type.singular}` : `Add ${type.singular}`}
        description={editing?.item ? editing.item[type.titleKey] : 'Saved as a draft unless you choose Published.'}
        footer={
          <>
            <Button variant="secondary" onClick={close} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </>
        }
      >
        {editing && (
          <form onSubmit={save} noValidate className="grid gap-4 sm:grid-cols-2">
            {fields.map((f) => {
              const input = (
                <FieldInput
                  field={f}
                  value={form[f.key]}
                  onChange={(v) => setValue(f.key, v)}
                  setValue={setValue}
                  values={form}
                  error={errors[f.key]}
                  categories={needsCategories ? categories : []}
                />
              );
              return (
                <div key={f.key} className={cn(f.span === 2 && 'sm:col-span-2')}>
                  {f.type === 'bool' ? (
                    <>
                      {input}
                      {errors[f.key] && <p className="text-xs font-medium text-red-600">{errors[f.key]}</p>}
                    </>
                  ) : (
                    <Field label={f.label} htmlFor={`f-${f.key}`} error={errors[f.key]} hint={f.hint} optional={f.optional}>
                      {input}
                    </Field>
                  )}
                </div>
              );
            })}
            <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        title={`Delete this ${type.singular}?`}
        message={`“${removing?.[type.titleKey]}” will be removed from the website and the dashboard. This cannot be undone.${type.path === '/education/categories' ? ' Blogs in this category keep their content but lose the category.' : ''}`}
        confirmLabel="Delete"
        onConfirm={remove}
        onClose={() => setRemoving(null)}
      />
    </>
  );
}
