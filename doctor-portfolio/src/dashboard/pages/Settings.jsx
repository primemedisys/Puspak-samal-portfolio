import { useState } from 'react';
import { Check, KeyRound, LoaderCircle, LockKeyhole, Pencil, Plus, Tags, Trash2, X } from 'lucide-react';
import TextField from '../../components/ui/TextField';
import { changePassword } from '../../services/authService';
import IntegrationPanel from '../components/IntegrationPanel';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, PageTitle, Panel, Skeleton, inputClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useCategories, { invalidateCategories } from '../useCategories';
import { createCategory, deleteCategory, updateCategory } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { roleLabel } from '../../config/dashboardNav';
import usePageTitle from '../../hooks/usePageTitle';
import { cn, formatPhone } from '../../utils/cn';

function CategoryManager() {
  const toast = useToast();
  const { categories, loading } = useCategories();
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState(null); // { id, name }
  const [busyId, setBusyId] = useState(null);
  const [toDelete, setToDelete] = useState(null);

  const run = async (id, fn) => {
    setBusyId(id);
    try {
      const res = await fn();
      toast.success(res.message);
      invalidateCategories();
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const add = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setAdding(true);
    if (await run('new', () => createCategory({ name: name.trim() }))) setName('');
    setAdding(false);
  };

  return (
    <Panel title="Patient categories" actions={<span className="text-xs text-slate-500">{categories.length} total</span>}>
      <form onSubmit={add} className="flex gap-2 border-b border-slate-100 p-4 dark:border-white/10">
        <label className="flex-1">
          <span className="sr-only">New category name</span>
          <input className={inputClass()} placeholder="New category, e.g. Shoulder Patients" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
        </label>
        <Button type="submit" iconLeft={adding ? LoaderCircle : Plus} disabled={adding || name.trim().length < 2} className={cn(adding && '[&_svg]:animate-spin')}>
          Add
        </Button>
      </form>
      {loading ? (
        <div className="space-y-2 p-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <EmptyState icon={Tags} title="No categories" />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-white/10">
          {categories.map((c) => (
            <li key={c._id} className={cn('flex flex-wrap items-center gap-3 px-4 py-3', !c.isActive && 'opacity-60')}>
              {editing?.id === c._id ? (
                <form
                  className="flex flex-1 gap-2"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (await run(c._id, () => updateCategory(c._id, { name: editing.name.trim() }))) setEditing(null);
                  }}
                >
                  <label className="flex-1">
                    <span className="sr-only">Category name</span>
                    <input className={inputClass()} value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={60} autoFocus />
                  </label>
                  <Button type="submit" size="sm" iconLeft={Check} disabled={busyId === c._id}>
                    Save
                  </Button>
                  <Button type="button" size="sm" variant="ghost" iconLeft={X} onClick={() => setEditing(null)}>
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-ink dark:text-white">
                      {c.name} {!c.isActive && <span className="text-xs font-normal text-slate-500">(inactive)</span>}
                    </p>
                    <p className="text-xs text-slate-500">
                      {c.patientCount} patient{c.patientCount === 1 ? '' : 's'}
                    </p>
                  </div>
                  <button type="button" onClick={() => setEditing({ id: c._id, name: c.name })} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5" aria-label={`Rename ${c.name}`}>
                    <Pencil className="size-4" />
                  </button>
                  <Button size="sm" variant="secondary" disabled={busyId === c._id} onClick={() => run(c._id, () => updateCategory(c._id, { isActive: !c.isActive }))}>
                    {c.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setToDelete(c)}
                    disabled={c.patientCount > 0}
                    title={c.patientCount > 0 ? 'In use – deactivate instead' : 'Delete'}
                    className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-30 dark:hover:bg-red-500/10"
                    aria-label={`Delete ${c.name}`}
                  >
                    <Trash2 className="size-4" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 dark:border-white/10">
        Inactive categories are hidden when adding patients but kept on existing records. Categories in use cannot be deleted.
      </p>
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete category?"
        message={toDelete ? `“${toDelete.name}” will be removed.` : ''}
        confirmLabel="Delete"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          await run(toDelete._id, () => deleteCategory(toDelete._id));
          setToDelete(null);
        }}
      />
    </Panel>
  );
}

function ChangePasswordPanel() {
  const toast = useToast();
  const blank = { currentPassword: '', newPassword: '', confirmPassword: '' };
  const [values, setValues] = useState(blank);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    setValues((v) => ({ ...v, [k]: e.target.value }));
    setErrors((er) => ({ ...er, [k]: undefined }));
  };
  const submit = async (e) => {
    e.preventDefault();
    const found = {};
    if (!values.currentPassword) found.currentPassword = 'Enter your current password.';
    if (values.newPassword.length < 8 || !/[A-Za-z]/.test(values.newPassword) || !/\d/.test(values.newPassword)) found.newPassword = 'At least 8 characters, with a letter and a number.';
    if (values.confirmPassword !== values.newPassword) found.confirmPassword = 'Passwords do not match.';
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    try {
      const res = await changePassword(values);
      toast.success(res.message);
      setValues(blank);
    } catch (err) {
      const details = err?.response?.data?.details;
      if (Array.isArray(details)) setErrors(Object.fromEntries(details.map((d) => [d.field, d.message])));
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Panel title="Change password" bodyClassName="p-5">
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField label="Current password" type="password" icon={LockKeyhole} autoComplete="current-password" value={values.currentPassword} onChange={set('currentPassword')} error={errors.currentPassword} maxLength={128} />
        <TextField label="New password" type="password" icon={KeyRound} autoComplete="new-password" value={values.newPassword} onChange={set('newPassword')} error={errors.newPassword} hint="At least 8 characters, with a letter and a number." maxLength={128} />
        <TextField label="Confirm new password" type="password" icon={KeyRound} autoComplete="new-password" value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} maxLength={128} />
        <Button type="submit" iconLeft={busy ? LoaderCircle : KeyRound} disabled={busy} className={cn('w-full', busy && '[&_svg]:animate-spin')}>
          Update password
        </Button>
        <p className="text-xs text-slate-500">You stay signed in here; other devices are signed out.</p>
      </form>
    </Panel>
  );
}

function AccountPanel({ user, isAdmin }) {
  return (
    <Panel title="Your account" bodyClassName="p-5">
      <dl className="space-y-3 text-sm">
        {[
          ['Name', user.name],
          ['Role', roleLabel[user.role]],
          ['Email', user.email],
          ['Phone', formatPhone(user.phone)],
        ].map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3">
            <dt className="text-slate-500">{k}</dt>
            <dd className="truncate font-medium text-ink dark:text-white">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-slate-500">
        {isAdmin ? (
          <>
            Name, email and phone come from the backend .env file. A password changed here stays in effect until <code className="font-mono">npm run seed -- --reset</code> is run.
          </>
        ) : (
          'Ask the doctor to update your name, email or phone.'
        )}
      </p>
    </Panel>
  );
}

export default function Settings() {
  const { user, isAdmin } = useAuth();
  usePageTitle(isAdmin ? 'Settings' : 'My account');
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl space-y-6">
        <PageTitle title="My account" description="Your details and password." />
        <AccountPanel user={user} isAdmin={false} />
        <ChangePasswordPanel />
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Settings" description="Patient categories, AI service connection and your account." />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <CategoryManager />
          <IntegrationPanel />
        </div>
        <div className="space-y-6 lg:col-span-2">
          <AccountPanel user={user} isAdmin />
          <ChangePasswordPanel />
        </div>
      </div>
    </div>
  );
}
