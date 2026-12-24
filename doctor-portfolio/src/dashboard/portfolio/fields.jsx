// Form controls for the Portfolio CMS (dashboard). Plain controlled inputs – no form library.
import { useEffect, useId, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, FileText, Film, ImagePlus, Images, LoaderCircle, Plus, Trash2, Upload, X } from 'lucide-react';
import { Field, inputClass, textareaClass } from '../components/ui';
import Modal from '../../components/common/Modal';
import Button from '../../components/ui/Button';
import { ICONS, ICON_NAMES } from '../../config/icons';
import { resolveMedia, siteImages, youtubeIdFrom, youtubeThumb } from '../../config/media';
import { getMediaStatus, listManaged, uploadMedia } from '../../services/portfolioService';
import { getErrorMessage } from '../../services/api';
import { cn } from '../../utils/cn';

// ── Shared lookups (fetched once per dashboard visit) ──
let mediaStatusPromise;
export function useMediaStatus() {
  const [status, setStatus] = useState(null);
  useEffect(() => {
    mediaStatusPromise ||= getMediaStatus().catch(() => ({ uploads: false, limitsMb: {} }));
    mediaStatusPromise.then(setStatus);
  }, []);
  return status;
}

export function useEducationCategories() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    listManaged('/education/categories', { limit: 200 })
      .then((d) => setItems(d.items))
      .catch(() => setItems([]));
  }, []);
  return items;
}

// ── Media (image / video / PDF): upload to Cloudinary, pick a website image, or paste a link ──
const ACCEPT = { image: 'image/jpeg,image/png,image/webp,image/gif', video: 'video/mp4,video/webm,video/quicktime', pdf: 'application/pdf' };
const PLACEHOLDER = {
  image: 'https://res.cloudinary.com/…',
  video: 'https://…/video.mp4, YouTube link or /videos/file.mp4',
  pdf: 'https://… (PDF or journal page)',
};

function MediaPreview({ kind, value }) {
  if (!value) return null;
  if (kind === 'image') {
    const url = resolveMedia(value);
    return url ? <img src={url} alt="" className="h-20 w-28 rounded-lg border border-slate-200 object-cover dark:border-white/10" /> : null;
  }
  if (kind === 'video') {
    const yt = youtubeIdFrom(value);
    return yt ? (
      <img src={youtubeThumb(yt)} alt="" className="h-20 w-32 rounded-lg object-cover" />
    ) : (
      <span className="grid h-20 w-28 place-items-center rounded-lg bg-slate-900 text-slate-300">
        <Film className="size-6" aria-hidden="true" />
      </span>
    );
  }
  return (
    <a href={value} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300">
      <FileText className="size-4" aria-hidden="true" /> Open file
    </a>
  );
}

export function MediaField({ id, kind = 'image', value, onChange, onUploaded, error }) {
  const status = useMediaStatus();
  const fileRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [picker, setPicker] = useState(false);
  const showUrl = !value || /^https?:|^\//.test(value);

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError('');
    setProgress(0);
    try {
      const media = await uploadMedia(file, kind, setProgress);
      onChange(media.url);
      onUploaded?.(media);
    } catch (err) {
      setUploadError(getErrorMessage(err));
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <MediaPreview kind={kind} value={value} />
        <div className="flex flex-wrap gap-2">
          {status?.uploads && (
            <Button size="sm" variant="secondary" iconLeft={progress === null ? Upload : LoaderCircle} disabled={progress !== null} onClick={() => fileRef.current?.click()}>
              {progress === null ? `Upload ${kind === 'pdf' ? 'PDF' : kind}` : `Uploading ${progress}%`}
            </Button>
          )}
          {kind === 'image' && (
            <Button size="sm" variant="secondary" iconLeft={Images} onClick={() => setPicker(true)}>
              Website images
            </Button>
          )}
          {value && (
            <Button size="sm" variant="ghost" iconLeft={X} onClick={() => onChange('')}>
              Remove
            </Button>
          )}
        </div>
        <input ref={fileRef} type="file" accept={ACCEPT[kind]} className="hidden" onChange={onFile} />
      </div>
      {value?.startsWith('site:') ? (
        <p className="text-xs text-slate-500">Website image: {value.slice(5)}</p>
      ) : (
        showUrl && <input id={id} className={inputClass(error)} value={value || ''} onChange={(e) => onChange(e.target.value.trim())} placeholder={PLACEHOLDER[kind]} />
      )}
      {status && !status.uploads && (
        <p className="text-xs text-slate-500">Uploading needs Cloudinary keys on the server – until then paste a link{kind === 'image' ? ' or choose a website image' : ''}.</p>
      )}
      {uploadError && <p className="text-xs font-medium text-red-600 dark:text-red-400">{uploadError}</p>}

      <Modal open={picker} onClose={() => setPicker(false)} title="Website images" description="Images already used on the website." size="lg">
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {Object.entries(siteImages).map(([file, url]) => (
            <li key={file}>
              <button
                type="button"
                onClick={() => {
                  onChange(`site:${file}`);
                  setPicker(false);
                }}
                className={cn('block w-full overflow-hidden rounded-xl border-2 text-left', value === `site:${file}` ? 'border-brand-500' : 'border-transparent hover:border-brand-200')}
              >
                <img src={url} alt="" loading="lazy" className="aspect-[4/3] w-full bg-slate-100 object-cover" />
                <span className="block truncate px-1 py-1 text-[11px] text-slate-500">{file}</span>
              </button>
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}

// ── Lists ──

/** One item per line. */
export function LinesField({ id, value = [], onChange, error, placeholder = 'One item per line' }) {
  const [text, setText] = useState(value.join('\n'));
  const last = useRef(value);
  useEffect(() => {
    if (value !== last.current && value.join('\n') !== text.split('\n').map((s) => s.trim()).filter(Boolean).join('\n')) setText(value.join('\n'));
    last.current = value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <textarea
      id={id}
      rows={Math.min(8, Math.max(3, value.length + 1))}
      className={textareaClass(error)}
      value={text}
      placeholder={placeholder}
      onChange={(e) => {
        setText(e.target.value);
        const next = e.target.value.split('\n').map((s) => s.trim()).filter(Boolean);
        last.current = next;
        onChange(next);
      }}
    />
  );
}

const move = (arr, i, d) => {
  const next = [...arr];
  [next[i], next[i + d]] = [next[i + d], next[i]];
  return next;
};

/**
 * Editable list of objects (FAQs, slides, timeline entries...).
 * fields: [{ key, label, type: 'text' | 'textarea' | 'select' | 'bool' | 'image' | 'video', options?, max? }]
 */
export function ObjectListField({ value = [], onChange, fields, itemLabel = 'item', max = 30, blank }) {
  const uid = useId();
  const update = (i, key, v) => onChange(value.map((row, j) => (j === i ? { ...row, [key]: v } : row)));
  return (
    <div className="space-y-3">
      {value.map((row, i) => (
        <div key={i} className="rounded-xl border border-slate-200 p-3 dark:border-white/10">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {itemLabel} {i + 1}
            </span>
            <span className="flex gap-1">
              <IconButton label="Move up" icon={ArrowUp} disabled={i === 0} onClick={() => onChange(move(value, i, -1))} />
              <IconButton label="Move down" icon={ArrowDown} disabled={i === value.length - 1} onClick={() => onChange(move(value, i, 1))} />
              <IconButton label={`Remove ${itemLabel}`} icon={Trash2} danger onClick={() => onChange(value.filter((_, j) => j !== i))} />
            </span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => {
              const fid = `${uid}-${i}-${f.key}`;
              return (
                <Field key={f.key} label={f.label} htmlFor={fid} className={f.span === 2 || f.type === 'textarea' || f.type === 'image' || f.type === 'video' ? 'sm:col-span-2' : ''} hint={f.hint}>
                  <SimpleInput id={fid} field={f} value={row[f.key]} onChange={(v) => update(i, f.key, v)} />
                </Field>
              );
            })}
          </div>
        </div>
      ))}
      {value.length < max && (
        <Button size="sm" variant="secondary" iconLeft={Plus} onClick={() => onChange([...value, { ...blank }])}>
          Add {itemLabel}
        </Button>
      )}
    </div>
  );
}

function IconButton({ label, icon: Icon, onClick, disabled, danger }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={cn('grid size-7 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-white/5', danger && 'hover:bg-red-50 hover:text-red-600')}
    >
      <Icon className="size-4" />
    </button>
  );
}

function SimpleInput({ id, field, value, onChange }) {
  if (field.type === 'textarea') return <textarea id={id} rows={field.rows || 3} maxLength={field.max} className={textareaClass()} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  if (field.type === 'bool')
    return (
      <label className="flex h-11 items-center gap-2 text-sm">
        <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-brand-600" /> {field.checkLabel || 'Yes'}
      </label>
    );
  if (field.type === 'select')
    return (
      <select id={id} className={inputClass()} value={value || ''} onChange={(e) => onChange(e.target.value)}>
        {field.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  if (field.type === 'image' || field.type === 'video') return <MediaField id={id} kind={field.type} value={value} onChange={onChange} />;
  return <input id={id} className={inputClass()} maxLength={field.max} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={field.placeholder} />;
}

export function IconPicker({ value, onChange }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Icon">
      {ICON_NAMES.map((name) => {
        const Icon = ICONS[name];
        const active = value === name;
        return (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={name}
            title={name}
            onClick={() => onChange(name)}
            className={cn('grid size-9 place-items-center rounded-lg border transition', active ? 'border-brand-500 bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-200' : 'border-slate-200 text-slate-500 hover:border-brand-300 dark:border-white/10')}
          >
            <Icon className="size-[18px]" />
          </button>
        );
      })}
    </div>
  );
}

function ImagesField({ value = [], onChange }) {
  return (
    <div className="space-y-3">
      {value.map((img, i) => (
        <div key={i} className="flex items-start gap-2">
          <div className="flex-1">
            <MediaField kind="image" value={img} onChange={(v) => onChange(v ? value.map((x, j) => (j === i ? v : x)) : value.filter((_, j) => j !== i))} />
          </div>
        </div>
      ))}
      {value.length < 12 && (
        <Button size="sm" variant="secondary" iconLeft={ImagePlus} onClick={() => onChange([...value, ''])}>
          Add image
        </Button>
      )}
    </div>
  );
}

/**
 * One input for any CMS field definition (see contentTypes.js).
 * `setValue(key, v)` lets a field update another (e.g. an uploaded video fills its thumbnail).
 */
export function FieldInput({ field, value, onChange, error, setValue, values, categories }) {
  const id = `f-${field.key}`;
  switch (field.type) {
    case 'textarea':
    case 'content':
      return (
        <textarea
          id={id}
          rows={field.rows || 3}
          maxLength={field.max}
          className={cn(textareaClass(error), field.type === 'content' && 'font-mono text-[13px] leading-relaxed')}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case 'image':
      return <MediaField id={id} kind="image" value={value} onChange={onChange} error={error} />;
    case 'video':
      return (
        <MediaField
          id={id}
          kind="video"
          value={value}
          onChange={onChange}
          error={error}
          onUploaded={(m) => field.posterTo && m.poster && !values[field.posterTo] && setValue(field.posterTo, m.poster)}
        />
      );
    case 'pdf':
      return <MediaField id={id} kind="pdf" value={value} onChange={onChange} error={error} />;
    case 'images':
      return <ImagesField value={value} onChange={(v) => onChange(v.filter((x, i, a) => x || i === a.length - 1))} />;
    case 'list':
      return <LinesField id={id} value={value || []} onChange={onChange} error={error} />;
    case 'phones':
      return <LinesField id={id} value={value || []} onChange={onChange} error={error} placeholder={'+917873366631\n+917873366632'} />;
    case 'faqs':
      return (
        <ObjectListField
          value={value || []}
          onChange={onChange}
          itemLabel="FAQ"
          max={40}
          blank={{ question: '', answer: '' }}
          fields={[
            { key: 'question', label: 'Question', max: 300, span: 2 },
            { key: 'answer', label: 'Answer', type: 'textarea', max: 2000 },
          ]}
        />
      );
    case 'icon':
      return <IconPicker value={value} onChange={onChange} />;
    case 'bool':
      return (
        <label className="flex min-h-11 items-center gap-2.5 text-sm">
          <input id={id} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-brand-600" />
          {field.label}
        </label>
      );
    case 'status':
      return (
        <select id={id} className={inputClass(error)} value={value || 'draft'} onChange={(e) => onChange(e.target.value)}>
          <option value="draft">Draft – hidden from the website</option>
          <option value="published">Published – visible on the website</option>
        </select>
      );
    case 'select':
      return (
        <select id={id} className={inputClass(error)} value={value || ''} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      );
    case 'category':
      return (
        <select id={id} className={inputClass(error)} value={value?._id || value || ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">{field.required ? 'Choose a category…' : 'No category'}</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
              {c.status === 'draft' ? ' (draft)' : ''}
            </option>
          ))}
        </select>
      );
    case 'rating':
      return (
        <select id={id} className={inputClass(error)} value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          <option value="">No rating</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {'★'.repeat(n)} ({n})
            </option>
          ))}
        </select>
      );
    case 'number':
      return <input id={id} type="number" min={0} max={10000} className={inputClass(error)} value={value ?? 0} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} />;
    case 'date':
      return <input id={id} type="date" className={inputClass(error)} value={value ? String(value).slice(0, 10) : ''} onChange={(e) => onChange(e.target.value)} />;
    case 'url':
      return <input id={id} type="url" className={inputClass(error)} value={value || ''} onChange={(e) => onChange(e.target.value.trim())} placeholder="https://…" />;
    default:
      return <input id={id} className={inputClass(error)} maxLength={field.max} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  }
}
