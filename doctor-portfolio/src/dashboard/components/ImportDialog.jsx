import { useEffect, useRef, useState } from 'react';
import { CircleCheck, FileSpreadsheet, LoaderCircle, TriangleAlert, Upload } from 'lucide-react';
import Modal from '../../components/common/Modal';
import { Field, inputClass } from './ui';
import Button from '../../components/ui/Button';
import useCategories from '../useCategories';
import { importPatients } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { formatDay } from '../constants';
import { cn, formatPhone } from '../../utils/cn';

const COLUMNS = ['Name', 'Phone', 'Category', 'Age', 'Gender', 'Date of Birth', 'Treatment', 'Surgery', 'Surgery Date', 'Appointment Date', 'Follow-up Date', 'Language', 'Notes'];

/** Three steps: choose file → check (dry run, nothing saved) → import. */
export default function ImportDialog({ open, onClose, onImported }) {
  const toast = useToast();
  const { active } = useCategories();
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [onDuplicate, setOnDuplicate] = useState('skip');
  const [defaultCategory, setDefaultCategory] = useState('');
  const [preview, setPreview] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setFile(null);
      setPreview(null);
      setResult(null);
      setError('');
      setOnDuplicate('skip');
      setDefaultCategory('');
    }
  }, [open]);

  const options = () => ({ onDuplicate, defaultCategory: defaultCategory || undefined });

  const check = async () => {
    setBusy(true);
    setError('');
    setPreview(null);
    try {
      const res = await importPatients(file, { ...options(), dryRun: true });
      setPreview(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'The file could not be checked.'));
    } finally {
      setBusy(false);
    }
  };

  const commit = async () => {
    setBusy(true);
    setError('');
    try {
      const res = await importPatients(file, options());
      setResult(res);
      toast.success(res.message);
      onImported?.();
    } catch (err) {
      setError(getErrorMessage(err, 'The import failed. Nothing was saved.'));
    } finally {
      setBusy(false);
    }
  };

  const pick = (f) => {
    setFile(f || null);
    setPreview(null);
    setError('');
  };

  const importable = preview ? preview.newPatients + (onDuplicate === 'update' ? preview.duplicates : 0) : 0;

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={busy}
      size="lg"
      title="Import patients"
      description="Upload a .csv or .xlsx file (up to 2,000 rows). Check it first – nothing is saved until you import."
      footer={
        result ? (
          <Button onClick={onClose}>Done</Button>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            {!preview ? (
              <Button onClick={check} disabled={!file || busy} iconLeft={busy ? LoaderCircle : FileSpreadsheet} className={cn(busy && '[&_svg]:animate-spin')}>
                {busy ? 'Checking…' : 'Check file'}
              </Button>
            ) : (
              <Button onClick={commit} disabled={busy || importable === 0} iconLeft={busy ? LoaderCircle : Upload} className={cn(busy && '[&_svg]:animate-spin')}>
                {busy ? 'Importing…' : `Import ${importable} patient${importable === 1 ? '' : 's'}`}
              </Button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center" role="status">
          <CircleCheck className="size-12 text-accent-500" aria-hidden="true" />
          <p className="text-lg font-bold">{result.message}</p>
          {result.data.errors.length > 0 && <p className="text-sm text-slate-500">Rows with errors were not imported. Fix them in the file and import again.</p>}
        </div>
      ) : (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              pick(e.dataTransfer.files?.[0]);
            }}
            className="flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 p-8 text-center transition-colors hover:border-brand-400 hover:bg-brand-50/40 dark:border-white/15 dark:hover:bg-white/5"
          >
            <FileSpreadsheet className="size-10 text-brand-600 dark:text-brand-400" aria-hidden="true" />
            <span className="font-semibold text-ink dark:text-white">{file ? file.name : 'Choose a file or drop it here'}</span>
            <span className="text-xs text-slate-500">{file ? `${(file.size / 1024).toFixed(0)} KB` : 'CSV or Excel (.xlsx), max 2 MB'}</span>
          </button>
          <input ref={inputRef} type="file" accept=".csv,.xlsx" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="If a patient already exists (same name + phone)" htmlFor="imp-dup">
              <select id="imp-dup" className={inputClass()} value={onDuplicate} onChange={(e) => { setOnDuplicate(e.target.value); setPreview(null); }}>
                <option value="skip">Skip it</option>
                <option value="update">Update it with the file’s values</option>
              </select>
            </Field>
            <Field label="Category for rows without one" optional htmlFor="imp-cat">
              <select id="imp-cat" className={inputClass()} value={defaultCategory} onChange={(e) => { setDefaultCategory(e.target.value); setPreview(null); }}>
                <option value="">None – treat as an error</option>
                {active.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          {!preview && (
            <details className="rounded-2xl bg-slate-50 p-4 text-sm dark:bg-white/5">
              <summary className="cursor-pointer font-semibold">Accepted columns</summary>
              <p className="mt-2 text-slate-600 dark:text-slate-400">
                Required: <strong>Name</strong>, <strong>Phone</strong>, <strong>Category</strong> (matching a category name). Optional:{' '}
                {COLUMNS.slice(3).join(', ')}. Dates as DD-MM-YYYY or Excel dates. Language: Odia, Hindi or English.
              </p>
            </details>
          )}

          {error && (
            <p role="alert" className="flex gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
              <TriangleAlert className="size-5 shrink-0" aria-hidden="true" /> {error}
            </p>
          )}

          {preview && (
            <div className="space-y-4">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  ['Rows in file', preview.totalRows],
                  ['New patients', preview.newPatients],
                  ['Already exist', preview.duplicates],
                  ['Rows with errors', preview.errors.length],
                ].map(([l, v]) => (
                  <div key={l} className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
                    <dt className="text-xs text-slate-500">{l}</dt>
                    <dd className="text-xl font-bold text-ink dark:text-white">{v}</dd>
                  </div>
                ))}
              </dl>
              {preview.ignoredColumns.length > 0 && <p className="text-xs text-slate-500">Ignored columns: {preview.ignoredColumns.join(', ')}</p>}

              {preview.errors.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-500/30 dark:bg-amber-500/10">
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">These rows will be skipped:</p>
                  <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-sm text-amber-900 dark:text-amber-100">
                    {preview.errors.map((e) => (
                      <li key={e.row}>
                        Row {e.row}: {e.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {preview.preview.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10">
                  <table className="w-full text-left text-sm">
                    <caption className="sr-only">First rows that will be imported</caption>
                    <thead className="bg-slate-50 text-xs text-slate-500 uppercase dark:bg-white/5">
                      <tr>
                        <th className="px-3 py-2">Row</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Phone</th>
                        <th className="px-3 py-2">Category</th>
                        <th className="px-3 py-2">Follow-up</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-white/10">
                      {preview.preview.map((p) => (
                        <tr key={p.row}>
                          <td className="px-3 py-2 text-slate-500">{p.row}</td>
                          <td className="px-3 py-2 font-medium">{p.name}</td>
                          <td className="px-3 py-2">{formatPhone(p.phone)}</td>
                          <td className="px-3 py-2">{p.category}</td>
                          <td className="px-3 py-2">{formatDay(p.followUpDate)}</td>
                          <td className="px-3 py-2 text-xs">{p.existing ? `Exists (${p.existing}) – ${onDuplicate === 'update' ? 'update' : 'skip'}` : 'New'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}
