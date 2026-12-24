import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Ban, Mail, Phone, RefreshCw, RotateCcw, Search, TriangleAlert, UserCheck, UsersRound, UserX } from 'lucide-react';
import { listStaff, updateStaffStatus } from '../../services/staffService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../components/ConfirmDialog';
import StatusBadge from '../components/StatusBadge';
import Button from '../../components/ui/Button';
import usePageTitle from '../../hooks/usePageTitle';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

const TABS = [
  { value: 'pending', label: 'Awaiting approval' },
  { value: 'active', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'disabled', label: 'Disabled' },
  { value: '', label: 'All' },
];

const EMPTY_TEXT = {
  pending: 'No registrations are waiting for approval.',
  active: 'No approved receptionists yet.',
  rejected: 'No rejected registrations.',
  disabled: 'No disabled accounts.',
  '': 'No receptionist accounts yet.',
};

// What each confirmation dialog says.
const ACTIONS = {
  reject: {
    status: 'rejected',
    title: 'Reject this registration?',
    message: (u) => `${u.name} will not be able to log in. You can approve them later if needed.`,
    confirmLabel: 'Reject',
    withReason: true,
  },
  disable: {
    status: 'disabled',
    title: 'Disable access?',
    message: (u) => `${u.name} will be signed out immediately and will no longer be able to log in.`,
    confirmLabel: 'Disable access',
    withReason: true,
  },
};

export default function Staff() {
  usePageTitle('Staff & Approvals');
  const toast = useToast();
  const { refreshBadges } = useOutletContext();

  const [tab, setTab] = useState('pending');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [data, setData] = useState({ items: [], counts: {} });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [confirm, setConfirm] = useState(null); // { action, user }

  // Debounce the search box.
  useEffect(() => {
    const id = setTimeout(() => setQuery(search.trim()), 350);
    return () => clearTimeout(id);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await listStaff({ status: tab || undefined, search: query || undefined, limit: 100 });
      setData({ items: res.items, counts: res.counts });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [tab, query]);

  useEffect(() => {
    load();
  }, [load]);

  const changeStatus = async (user, status, reason) => {
    setBusyId(user._id);
    try {
      const res = await updateStaffStatus(user._id, status, reason);
      toast.success(res.message);
      await Promise.all([load(), refreshBadges()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const total = Object.values(data.counts).reduce((a, b) => a + b, 0);

  return (
    <div className="mx-auto max-w-6xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">Staff & approvals</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Receptionists who register on the website appear here. They can log in only after you approve them.
          </p>
        </div>
        <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={load} disabled={loading} className={cn(loading && '[&_svg]:animate-spin')}>
          Refresh
        </Button>
      </div>

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-white p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10" role="tablist" aria-label="Filter by status">
          {TABS.map((t) => {
            const count = t.value ? data.counts[t.value] || 0 : total;
            const active = tab === t.value;
            return (
              <button
                key={t.label}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.value)}
                className={cn('relative shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors', active ? 'text-white' : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white')}
              >
                {active && <motion.span layoutId="staff-tab" className="absolute inset-0 rounded-xl bg-brand-600" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                <span className="relative">
                  {t.label} <span className={cn('ml-1 text-xs', active ? 'text-brand-100' : 'text-slate-400')}>{count}</span>
                </span>
              </button>
            );
          })}
        </div>
        <label className="relative block lg:w-72">
          <span className="sr-only">Search staff</span>
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or phone"
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
          />
        </label>
      </div>

      <section className="card mt-4 overflow-hidden">
        {error ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <TriangleAlert className="size-8 text-red-500" aria-hidden="true" />
            <p className="text-sm text-slate-600 dark:text-slate-400">{error}</p>
            <Button variant="secondary" size="sm" onClick={load}>
              Try again
            </Button>
          </div>
        ) : loading && data.items.length === 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-white/10" aria-label="Loading">
            {Array.from({ length: 3 }).map((_, i) => (
              <li key={i} className="flex items-center gap-4 p-5">
                <span className="size-10 animate-pulse rounded-xl bg-slate-200 dark:bg-white/10" />
                <span className="h-4 w-48 animate-pulse rounded bg-slate-200 dark:bg-white/10" />
                <span className="h-4 flex-1 animate-pulse rounded bg-slate-100 dark:bg-white/5" />
              </li>
            ))}
          </ul>
        ) : data.items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 p-14 text-center">
            <UsersRound className="size-10 text-slate-300 dark:text-slate-600" aria-hidden="true" />
            <p className="font-semibold text-ink dark:text-white">{query ? 'No matches' : EMPTY_TEXT[tab]}</p>
            <p className="text-sm text-slate-500">New receptionists can register at /register.</p>
          </div>
        ) : (
          <ul className={cn('divide-y divide-slate-100 transition-opacity dark:divide-white/10', loading && 'opacity-60')}>
            {data.items.map((u) => {
              const busy = busyId === u._id;
              return (
                <li key={u._id} className="grid gap-4 p-5 md:grid-cols-[1.4fr_1.2fr_auto] md:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-sm font-bold text-white">
                      {u.name.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-semibold text-ink dark:text-white">
                        <span className="truncate">{u.name}</span> <StatusBadge status={u.status} />
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Registered {formatDateTime(u.createdAt)}
                        {u.approvedBy && u.status === 'active' && ` · approved by ${u.approvedBy.name}`}
                      </p>
                      {u.statusReason && u.status !== 'active' && <p className="mt-1 text-xs text-slate-500 italic">Note: {u.statusReason}</p>}
                    </div>
                  </div>
                  <div className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="size-4 shrink-0 text-slate-400" aria-hidden="true" /> {u.email}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="size-4 shrink-0 text-slate-400" aria-hidden="true" /> {formatPhone(u.phone)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 md:justify-end">
                    {u.status === 'pending' && (
                      <>
                        <Button size="sm" variant="accent" iconLeft={UserCheck} disabled={busy} onClick={() => changeStatus(u, 'active')}>
                          Approve
                        </Button>
                        <Button size="sm" variant="secondary" iconLeft={UserX} disabled={busy} onClick={() => setConfirm({ action: 'reject', user: u })}>
                          Reject
                        </Button>
                      </>
                    )}
                    {u.status === 'active' && (
                      <Button size="sm" variant="secondary" iconLeft={Ban} disabled={busy} onClick={() => setConfirm({ action: 'disable', user: u })}>
                        Disable
                      </Button>
                    )}
                    {(u.status === 'rejected' || u.status === 'disabled') && (
                      <Button size="sm" variant="secondary" iconLeft={RotateCcw} disabled={busy} onClick={() => changeStatus(u, 'active')}>
                        Approve access
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirm)}
        title={confirm && ACTIONS[confirm.action].title}
        message={confirm && ACTIONS[confirm.action].message(confirm.user)}
        confirmLabel={confirm && ACTIONS[confirm.action].confirmLabel}
        withReason={confirm && ACTIONS[confirm.action].withReason}
        onClose={() => setConfirm(null)}
        onConfirm={async (reason) => {
          const { action, user } = confirm;
          await changeStatus(user, ACTIONS[action].status, reason || undefined);
          setConfirm(null);
        }}
      />
    </div>
  );
}
