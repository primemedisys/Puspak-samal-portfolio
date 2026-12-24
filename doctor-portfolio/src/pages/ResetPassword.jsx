import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleCheck, KeyRound, LoaderCircle, LockKeyhole, TriangleAlert } from 'lucide-react';
import AuthShell from '../components/common/AuthShell';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { resetPassword } from '../services/authService';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

/** Opened from the emailed link: /reset-password#<token>. */
export default function ResetPassword() {
  usePageTitle('Set a new password');
  const [token] = useState(() => window.location.hash.slice(1));
  const [values, setValues] = useState({ password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [done, setDone] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Keep the token out of the address bar and browser history.
  useEffect(() => {
    if (window.location.hash) window.history.replaceState(window.history.state, '', window.location.pathname);
  }, []);

  const set = (k) => (e) => setValues((v) => ({ ...v, [k]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const found = {};
    if (values.password.length < 8 || !/[A-Za-z]/.test(values.password) || !/\d/.test(values.password)) found.password = 'Use at least 8 characters with a letter and a number.';
    if (values.confirmPassword !== values.password) found.confirmPassword = 'Passwords do not match.';
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) return;
    setSubmitting(true);
    try {
      const res = await resetPassword({ token, ...values });
      setDone(res.message);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      {done ? (
        <div role="status">
          <CircleCheck className="size-12 text-accent-500" aria-hidden="true" />
          <h1 className="mt-4 text-2xl font-bold">Password changed</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{done}</p>
          <Button to="/login" size="lg" className="mt-6 w-full">
            Go to login
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-bold sm:text-3xl">Set a new password</h1>
          {!token ? (
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              This page needs the link from your reset email.{' '}
              <Link to="/forgot-password" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                Request a new link
              </Link>
              .
            </p>
          ) : (
            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <TextField label="New password" type="password" icon={LockKeyhole} autoComplete="new-password" value={values.password} onChange={set('password')} error={errors.password} hint="At least 8 characters, with a letter and a number." maxLength={128} />
              <TextField label="Confirm new password" type="password" icon={KeyRound} autoComplete="new-password" value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} maxLength={128} />
              {serverError && (
                <p role="alert" className="flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
                  <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
                  <span>
                    {serverError}{' '}
                    <Link to="/forgot-password" className="font-semibold underline">
                      Request a new link
                    </Link>
                  </span>
                </p>
              )}
              <Button type="submit" size="lg" className={cn('w-full', submitting && '[&_svg]:animate-spin')} iconLeft={submitting ? LoaderCircle : KeyRound} disabled={submitting}>
                {submitting ? 'Saving…' : 'Change password'}
              </Button>
            </form>
          )}
        </>
      )}
    </AuthShell>
  );
}
