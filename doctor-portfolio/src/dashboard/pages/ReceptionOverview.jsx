import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, Check, CircleX, Clock3, FileSpreadsheet, Inbox, LoaderCircle, PhoneForwarded, RefreshCw, UserRoundPlus } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import AgentStatusBanner from '../components/AgentStatusBanner';
import EnquiriesPanel from '../components/EnquiriesPanel';
import PatientForm from '../components/PatientForm';
import ImportDialog from '../components/ImportDialog';
import BulkCallDialog from '../components/BulkCallDialog';
import { EmptyState, ErrorState, Panel, Skeleton } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import { getDashboardStats, listFollowUps, updateFollowUp } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { CALL_PURPOSE, FOLLOW_UP_TYPE } from '../constants';
import { FollowUpCell } from './Patients';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

const BASE = '/reception';
const WORKLIST_ROWS = 8;
const MAX_BULK = 200;

function Task({ icon: Icon, label, value, to, tone, loading }) {
  const tones = {
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
    brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300',
    green: 'bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-300',
  };
  return (
    <Link to={to} className="block rounded-3xl">
      <motion.div whileHover={{ y: -3 }} className="card flex items-center gap-4 p-5">
        <span className={cn('grid size-11 place-items-center rounded-2xl', tones[tone])}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <span className="flex-1">
          <span className="block text-sm text-slate-500">{label}</span>
          {loading ? <Skeleton className="mt-1 h-7 w-12" /> : <span className="block text-2xl font-bold text-ink dark:text-white">{value}</span>}
        </span>
        <ArrowRight className="size-4 text-slate-400" aria-hidden="true" />
      </motion.div>
    </Link>
  );
}

export default function ReceptionOverview() {
  usePageTitle('Reception desk');
  const { user } = useAuth();
  const toast = useToast();
  const stats = useApi(getDashboardStats, []);
  const due = useApi(() => listFollowUps({ date: 'due', limit: MAX_BULK }), []);
  const [addOpen, setAddOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const s = stats.data;
  const loading = stats.loading && !s;
  const reloadAll = () => {
    stats.reload();
    due.reload();
  };

  // One entry per patient who can be called now (not opted out, not already queued).
  const callable = useMemo(() => {
    const seen = new Map();
    (due.data?.items || []).forEach((f) => {
      const p = f.patient;
      if (p && !p.doNotCall && !['queued', 'processing'].includes(p.lastCallStatus) && !seen.has(p._id)) seen.set(p._id, p);
    });
    return [...seen.values()];
  }, [due.data]);

  const markDone = async (f) => {
    setBusyId(f._id);
    try {
      const res = await updateFollowUp(f._id, { status: 'done' });
      toast.success(res.message);
      reloadAll();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const today = s?.calls.today;
  const totalDue = due.data?.pagination.total ?? 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            Reception desk · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Hello, {user.name.split(' ')[0]}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" iconLeft={RefreshCw} onClick={reloadAll} disabled={stats.loading} className={cn(stats.loading && '[&_svg]:animate-spin')}>
            Refresh
          </Button>
          <Button variant="secondary" iconLeft={FileSpreadsheet} onClick={() => setImportOpen(true)}>
            Import
          </Button>
          <Button variant="secondary" iconLeft={UserRoundPlus} onClick={() => setAddOpen(true)}>
            Add patient
          </Button>
        </div>
      </div>

      {stats.error ? (
        <Panel>
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </Panel>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Task icon={CalendarClock} label="Follow-ups due now" value={s && s.followUps.today + s.followUps.overdue} to={`${BASE}/follow-ups`} tone="amber" loading={loading} />
          <Task icon={Clock3} label="Calls waiting / in progress" value={today && today.queued + today.processing} to={`${BASE}/calls`} tone="brand" loading={loading} />
          <Task icon={CircleX} label="Failed / unanswered today" value={today && today.failed + today.no_answer} to={`${BASE}/calls`} tone="red" loading={loading} />
          <Task icon={Inbox} label="New website enquiries" value={s?.enquiries.new} to={BASE} tone="green" loading={loading} />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          className="xl:col-span-2"
          title="Today’s worklist – due & overdue follow-ups"
          actions={
            <Button size="sm" variant="accent" iconLeft={PhoneForwarded} disabled={!callable.length} onClick={() => setBulkOpen(true)}>
              Forward {callable.length || ''} to AI agent
            </Button>
          }
        >
          {due.error ? (
            <ErrorState message={due.error} onRetry={due.reload} />
          ) : due.loading && !due.data ? (
            <div className="space-y-2 p-5">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : !due.data.items.length ? (
            <EmptyState icon={Check} title="Nothing due right now" text="No follow-ups are due today or overdue." />
          ) : (
            <>
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {due.data.items.slice(0, WORKLIST_ROWS).map((f) => (
                  <li key={f._id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-3">
                    <div className="min-w-0 basis-full sm:flex-1 sm:basis-0">
                      <Link to={`${BASE}/patients/${f.patient?._id}`} className="font-semibold text-ink hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
                        {f.patient?.name}
                      </Link>
                      <p className="text-xs text-slate-500">
                        {f.patient?.patientCode} · {formatPhone(f.patient?.phone)} · {f.patient?.category?.name} · {FOLLOW_UP_TYPE[f.type]}
                      </p>
                    </div>
                    <span className="w-32 text-sm">
                      <FollowUpCell date={f.dueDate} />
                    </span>
                    {f.patient?.doNotCall ? (
                      <span className="text-xs font-semibold text-red-600">Do not call</span>
                    ) : (
                      <StatusBadge kind="lastCall" status={f.patient?.lastCallStatus} />
                    )}
                    <Button size="sm" variant="secondary" iconLeft={busyId === f._id ? LoaderCircle : Check} disabled={busyId === f._id} onClick={() => markDone(f)}>
                      Done
                    </Button>
                  </li>
                ))}
              </ul>
              <p className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm text-slate-500 dark:border-white/10">
                <span>
                  Showing {Math.min(WORKLIST_ROWS, due.data.items.length)} of {totalDue}
                  {callable.length < due.data.items.length && ` · ${due.data.items.length - callable.length} already queued or opted out`}
                </span>
                <Link to={`${BASE}/follow-ups`} className="font-semibold text-brand-700 hover:underline dark:text-brand-300">
                  Open follow-ups
                </Link>
              </p>
            </>
          )}
        </Panel>

        <div className="space-y-6">
          <AgentStatusBanner />
          <Panel title="Recent calls" actions={<Link to={`${BASE}/calls/history`} className="text-sm font-semibold text-brand-700 dark:text-brand-300">View all</Link>}>
            {loading ? (
              <div className="space-y-2 p-5">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : !s?.recentCalls.length ? (
              <EmptyState icon={PhoneForwarded} title="No calls yet" />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {s.recentCalls.map((c) => (
                  <li key={c._id}>
                    <Link to={`${BASE}/calls/${c._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-semibold text-ink dark:text-white">{c.patientName}</span>
                        <span className="text-xs text-slate-500">
                          {CALL_PURPOSE[c.purpose]} · {formatDateTime(c.createdAt)}
                        </span>
                      </span>
                      <StatusBadge kind="call" status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      <EnquiriesPanel onChanged={stats.reload} />

      <PatientForm open={addOpen} patient={null} onClose={() => setAddOpen(false)} onSaved={reloadAll} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={reloadAll} />
      <BulkCallDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        patientIds={callable.map((p) => p._id)}
        patients={callable}
        basePath={BASE}
        onDone={reloadAll}
      />
    </div>
  );
}
