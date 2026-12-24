import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Hourglass, LoaderCircle, LockKeyhole, Mail, Phone, TriangleAlert, UserPlus, UserRound } from 'lucide-react';
import AuthShell from '../components/common/AuthShell';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import { homeFor, useAuth } from '../context/AuthContext';
import { register } from '../services/authService';
import { getErrorMessage } from '../services/api';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

const empty = { name: '', email: '', phone: '', password: '', confirmPassword: '' };

const validate = (v) => {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.email.trim())) e.email = 'Enter a valid email address.';
  const digits = v.phone.replace(/\D/g, '').replace(/^(91|0)(?=[6-9]\d{9}$)/, '');
  if (!/^[6-9]\d{9}$/.test(digits)) e.phone = 'Enter a valid 10-digit mobile number.';
  if (v.password.length < 8) e.password = 'Password must be at least 8 characters.';
  else if (!/[A-Za-z]/.test(v.password) || !/\d/.test(v.password)) e.password = 'Use at least one letter and one number.';
  if (v.confirmPassword !== v.password) e.confirmPassword = 'Passwords do not match.';
  return e;
};

export default function Register() {
  usePageTitle('Receptionist Registration');
  const { user } = useAuth();
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(null); // { email, message }

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const set = (name) => (e) => {
    setValues((v) => ({ ...v, [name]: e.target.value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    const found = validate(values);
    setErrors(found);
    setServerError('');
    if (Object.keys(found).length) return;

    setSubmitting(true);
    try {
      const res = await register({ ...values, name: values.name.trim(), email: values.email.trim() });
      setDone({ email: values.email.trim(), message: res.message });
      setValues(empty);
    } catch (err) {
      // Show field-level messages from the server next to the right input.
      const details = err?.response?.data?.details;
      if (Array.isArray(details)) {
        setErrors(Object.fromEntries(details.map((d) => [d.field, d.message === 'Already registered' ? 'This is already registered.' : d.message])));
      }
      setServerError(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <AuthShell>
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="grid size-16 place-items-center rounded-2xl bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300">
          <Hourglass className="size-8" aria-hidden="true" />
        </motion.div>
        <h1 className="mt-6 text-3xl font-bold tracking-tight">Waiting for approval</h1>
        <p className="mt-3 text-slate-600 dark:text-slate-400" role="status">
          {done.message} The doctor will review your request from the admin dashboard.
        </p>
        <ol className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
          <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-500 text-xs font-bold text-white">1</span> Registration received</li>
          <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-amber-500 text-xs font-bold text-white">2</span> Doctor reviews and approves your account</li>
          <li className="flex gap-3"><span className="grid size-6 shrink-0 place-items-center rounded-full bg-slate-300 text-xs font-bold text-white dark:bg-slate-700">3</span> Log in as Receptionist with your email or phone</li>
        </ol>
        <Button to="/login" state={{ role: 'receptionist', identifier: done.email }} size="lg" className="mt-8 w-full">
          Go to login
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <p className="text-xs font-semibold tracking-[0.16em] text-accent-600 uppercase dark:text-accent-400">Receptionist registration</p>
      <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Request access</h1>
      <p className="mt-2 text-slate-600 dark:text-slate-400">
        Your account will be active once the doctor approves it.
      </p>

      <form onSubmit={onSubmit} noValidate className="mt-8 space-y-4">
        <TextField label="Full name" icon={UserRound} autoComplete="name" value={values.name} onChange={set('name')} error={errors.name} maxLength={80} />
        <div className="grid gap-4">
          <TextField label="Email" type="email" icon={Mail} autoComplete="email" value={values.email} onChange={set('email')} error={errors.email} maxLength={120} />
          <TextField label="Mobile number" type="tel" icon={Phone} autoComplete="tel" inputMode="tel" placeholder="98765 43210" value={values.phone} onChange={set('phone')} error={errors.phone} maxLength={16} />
        </div>
        <TextField
          label="Password"
          type="password"
          icon={LockKeyhole}
          autoComplete="new-password"
          value={values.password}
          onChange={set('password')}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
          maxLength={128}
        />
        <TextField label="Confirm password" type="password" icon={LockKeyhole} autoComplete="new-password" value={values.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} maxLength={128} />

        <AnimatePresence>
          {serverError && (
            <motion.p
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              role="alert"
              className="flex gap-3 overflow-hidden rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200"
            >
              <TriangleAlert className="size-5 shrink-0" aria-hidden="true" /> {serverError}
            </motion.p>
          )}
        </AnimatePresence>

        <Button type="submit" size="lg" className={cn('w-full', submitting && '[&_svg]:animate-spin')} iconLeft={submitting ? LoaderCircle : UserPlus} disabled={submitting}>
          {submitting ? 'Submitting…' : 'Submit for approval'}
        </Button>
      </form>

      <p className="mt-8 text-center text-sm text-slate-600 dark:text-slate-400">
        Already approved?{' '}
        <Link to="/login" state={{ role: 'receptionist' }} className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
          Log in
        </Link>
      </p>
    </AuthShell>
  );
}
