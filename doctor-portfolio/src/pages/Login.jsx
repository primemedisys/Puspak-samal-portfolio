import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Headset, Hourglass, LoaderCircle, LockKeyhole, LogIn, Mail, Phone, Stethoscope, TriangleAlert } from 'lucide-react';
import AuthShell from '../components/common/AuthShell';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { homeFor, useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

const ROLES = [
  { value: 'admin', label: 'Admin / Doctor', description: 'Full access, including AI training', icon: Stethoscope },
  { value: 'receptionist', label: 'Receptionist', description: 'Patients, follow-ups and calls', icon: Headset },
];

const STATUS_CODES = ['ACCOUNT_PENDING', 'ACCOUNT_REJECTED', 'ACCOUNT_DISABLED'];

export default function Login() {
  usePageTitle('Staff Login');
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [role, setRole] = useState(location.state?.role || 'admin');
  const [identifier, setIdentifier] = useState(location.state?.identifier || '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState(null); // { message, code }
  const [submitting, setSubmitting] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const usingPhone = identifier && !/[a-z@]/i.test(identifier);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const found = {};
    if (!identifier.trim()) found.identifier = 'Enter your email address or phone number.';
    if (!password) found.password = 'Enter your password.';
    setErrors(found);
    setServerError(null);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const loggedIn = await login({ identifier: identifier.trim(), password, role });
      const from = location.state?.from;
      const home = homeFor(loggedIn.role);
      navigate(from && from.startsWith(home) ? from : home, { replace: true });
    } catch (err) {
      setServerError({ message: getErrorMessage(err, 'Login failed. Please try again.'), code: err?.response?.data?.code });
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  const isStatusError = STATUS_CODES.includes(serverError?.code);

  return (
    <AuthShell>
      <p className="text-xs font-semibold tracking-[0.16em] text-accent-600 uppercase dark:text-accent-400">Staff login</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Welcome back</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">Choose your login type and sign in with your email or phone number.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <fieldset>
          <legend className="text-sm font-semibold text-slate-700 dark:text-slate-200">Login as</legend>
          <div className="mt-2 grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const active = role === r.value;
              return (
                <label
                  key={r.value}
                  className={cn(
                    'relative cursor-pointer rounded-2xl border p-4 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-500',
                    active ? 'border-brand-500' : 'border-slate-200 hover:border-brand-300 dark:border-white/10 dark:hover:border-brand-400/50'
                  )}
                >
                  {active && (
                    <motion.span
                      layoutId="role-highlight"
                      className="absolute inset-0 rounded-2xl bg-brand-50 dark:bg-brand-500/10"
                      transition={{ type: 'spring', stiffness: 400, damping: 34 }}
                    />
                  )}
                  <input
                    type="radio"
                    name="role"
                    value={r.value}
                    checked={active}
                    onChange={() => {
                      setRole(r.value);
                      setServerError(null);
                    }}
                    className="sr-only"
                  />
                  <span className="relative block">
                    <r.icon className={cn('size-6', active ? 'text-brand-700 dark:text-brand-300' : 'text-slate-400')} aria-hidden="true" />
                    <span className="mt-3 block text-sm font-bold text-ink dark:text-white">{r.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-500 dark:text-slate-400">{r.description}</span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <TextField
          label="Email or phone number"
          icon={usingPhone ? Phone : Mail}
          autoComplete="username"
          placeholder="you@example.com or 98765 43210"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          error={errors.identifier}
          maxLength={120}
        />
        <TextField
          label="Password"
          type="password"
          icon={LockKeyhole}
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
          maxLength={128}
        />
        <p className="-mt-2 text-right text-sm">
          <Link to="/forgot-password" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
            Forgot password?
          </Link>
        </p>

        <AnimatePresence>
          {serverError && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              role="alert"
              className="overflow-hidden"
            >
              <div
                className={cn(
                  'flex gap-3 rounded-2xl border p-4 text-sm',
                  isStatusError
                    ? 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100'
                    : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
                )}
              >
                {isStatusError ? <Hourglass className="size-5 shrink-0" aria-hidden="true" /> : <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />}
                <span>{serverError.message}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <Button
          type="submit"
          size="lg"
          className={cn('w-full', submitting && '[&_svg]:animate-spin')}
          iconLeft={submitting ? LoaderCircle : LogIn}
          disabled={submitting}
        >
          {submitting ? 'Signing in…' : `Sign in as ${role === 'admin' ? 'Admin' : 'Receptionist'}`}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-600 dark:text-slate-400">
        New receptionist?{' '}
        <Link to="/register" className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
          Register for access
        </Link>
      </p>
    </AuthShell>
  );
}
