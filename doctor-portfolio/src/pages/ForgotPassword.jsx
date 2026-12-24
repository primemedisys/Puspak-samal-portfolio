import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoaderCircle, Mail, MailCheck, Send, TriangleAlert } from 'lucide-react';
import AuthShell from '../components/common/AuthShell';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { forgotPassword } from '../services/authService';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

export default function ForgotPassword() {
  usePageTitle('Forgot Password');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [serverError, setServerError] = useState('');
  const [sent, setSent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setServerError('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) return setError('Enter your registered email address.');
    setError('');
    setSubmitting(true);
    try {
      const res = await forgotPassword(email.trim());
      setSent(res.message);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthShell>
      {sent ? (
        <div role="status">
          <span className="grid size-14 place-items-center rounded-2xl bg-accent-100 text-accent-700 dark:bg-accent-500/15 dark:text-accent-300">
            <MailCheck className="size-7" aria-hidden="true" />
          </span>
          <h1 className="mt-5 text-2xl font-bold">Check your email</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{sent}</p>
          <Button to="/login" size="lg" className="mt-6 w-full">
            Back to login
          </Button>
        </div>
      ) : (
        <>
          <h1 className="text-2xl font-bold sm:text-3xl">Forgot password?</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">Enter your registered email address and we will send you a link to set a new password.</p>
          <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
            <TextField label="Email" type="email" icon={Mail} autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} error={error} maxLength={120} />
            {serverError && (
              <p role="alert" className="flex gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
                <TriangleAlert className="size-5 shrink-0" aria-hidden="true" /> {serverError}
              </p>
            )}
            <Button type="submit" size="lg" className={cn('w-full', submitting && '[&_svg]:animate-spin')} iconLeft={submitting ? LoaderCircle : Send} disabled={submitting}>
              {submitting ? 'Sending…' : 'Send reset link'}
            </Button>
          </form>
          <p className="mt-6 text-center text-sm">
            <Link to="/login" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
              Back to login
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
