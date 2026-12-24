import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, CalendarClock, CircleCheck, CircleX, Clock3, Hourglass, PhoneForwarded, RefreshCw, Timer, UserRoundPlus, UsersRound } from 'lucide-react';
import BarChart from '../components/BarChart';
import StatusBadge from '../components/StatusBadge';
import AgentStatusBanner from '../components/AgentStatusBanner';
import PatientForm from '../components/PatientForm';
import EnquiriesPanel from '../components/EnquiriesPanel';
import { EmptyState, ErrorState, Panel, Skeleton } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import useCategories from '../useCategories';
import { getDashboardStats } from '../../services/patientService';
import { homeFor, useAuth } from '../../context/AuthContext';
import { roleLabel } from '../../config/dashboardNav';
import usePageTitle from '../../hooks/usePageTitle';
import { CALL_PURPOSE, formatDuration } from '../constants';
import { cn, formatDateTime } from '../../utils/cn';
import { FollowUpCell } from './Patients';


const greeting = () => {
  const h = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const dayLabels = (ymd) => {
  const d = new Date(`${ymd}T00:00:00Z`);
  return {
    label: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }),
    short: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }),
  };
};

function Stat({ icon: Icon, label, value, sub, to, tone = 'brand', loading }) {
  const tones = {
    brand: 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300',
    green: 'bg-accent-50 text-accent-700 dark:bg-accent-500/10 dark:text-accent-300',
    red: 'bg-red-50 text-red-600 dark:bg-red-500/10 dark:text-red-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300',
  };
  const body = (
    <motion.div whileHover={to ? { y: -3 } : undefined} className="card flex h-full items-start gap-4 p-5">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-2xl', tones[tone])}>
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm text-slate-500">{label}</p>
        {loading ? <Skeleton className="mt-1 h-8 w-16" /> : <p className="text-2xl font-bold text-ink dark:text-white">{value}</p>}
        {sub && !loading && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
      </div>
      {to && <ArrowRight className="mt-1 size-4 text-slate-400" aria-hidden="true" />}
    </motion.div>
  );
  return to ? (
    <Link to={to} className="block rounded-3xl">
      {body}
    </Link>
  ) : (
    body
  );
}

export default function Overview() {
  const { user, isAdmin } = useAuth();
  usePageTitle('Dashboard');
  const base = homeFor(user.role);
  const stats = useApi(getDashboardStats, []);
  const { categories } = useCategories();
  const [addOpen, setAddOpen] = useState(false);

  const s = stats.data;
  const loading = stats.loading && !s;
  const today = s?.calls.today;
  const failedToday = today ? today.failed + today.no_answer : 0;

  const byCategory = [...categories].filter((c) => c.patientCount > 0).sort((a, b) => b.patientCount - a.patientCount);
  const maxCat = Math.max(1, ...byCategory.map((c) => c.patientCount));

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">
            {roleLabel[user.role]} · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Kolkata' })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            {greeting()}, {user.name}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" size="sm" iconLeft={RefreshCw} onClick={stats.reload} disabled={stats.loading} className={cn(stats.loading && '[&_svg]:animate-spin')}>
            Refresh
          </Button>
          <Button variant="secondary" iconLeft={UserRoundPlus} onClick={() => setAddOpen(true)}>
            Add patient
          </Button>
          <Button iconLeft={PhoneForwarded} to={`${base}/patients?followUp=due`}>
            Call patients due today
          </Button>
        </div>
      </div>

      {stats.error ? (
        <Panel>
          <ErrorState message={stats.error} onRetry={stats.reload} />
        </Panel>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Stat icon={UsersRound} label="Total patients" value={s?.patients.total} sub={s && `${s.patients.newToday} added today`} to={`${base}/patients`} loading={loading} />
            <Stat
              icon={CalendarClock}
              label="Follow-ups due today"
              value={s?.followUps.today}
              sub={s && (s.followUps.overdue ? `${s.followUps.overdue} overdue` : 'None overdue')}
              to={`${base}/follow-ups`}
              tone={s?.followUps.overdue ? 'amber' : 'brand'}
              loading={loading}
            />
            <Stat icon={Clock3} label="Calls sent today" value={today?.total} sub={today && `${today.queued + today.processing} waiting or in progress`} to={`${base}/calls`} loading={loading} />
            <Stat icon={CircleCheck} label="Completed calls today" value={today?.completed} sub={s && `${s.calls.allTime.completed} completed in total`} tone="green" to={`${base}/calls/history?status=completed`} loading={loading} />
            <Stat icon={CircleX} label="Failed / unanswered today" value={failedToday} sub={s && `${s.calls.allTime.failed + s.calls.allTime.no_answer} in total`} tone={failedToday ? 'red' : 'brand'} to={`${base}/calls`} loading={loading} />
            <Stat icon={Timer} label="Total call time" value={s ? formatDuration(s.calls.allTime.totalDurationSec) : undefined} sub={today && `${formatDuration(today.totalDurationSec)} today`} loading={loading} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Follow-ups due – next 7 days" bodyClassName="p-5">
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <BarChart
                  valueLabel="follow-ups"
                  emptyText="No follow-ups due this week."
                  data={s.followUps.next7Days.map((d) => ({ ...dayLabels(d.date), value: d.count }))}
                />
              )}
            </Panel>
            <Panel title="Calls sent – last 7 days" bodyClassName="p-5">
              {loading ? (
                <Skeleton className="h-48 w-full" />
              ) : (
                <BarChart
                  valueLabel="calls"
                  emptyText="No calls in the last 7 days."
                  data={s.calls.last7Days.map((d) => ({ ...dayLabels(d.date), value: d.count, detail: `${d.completed} completed · ${d.failed} failed / no answer` }))}
                />
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Patients by category" bodyClassName="p-5" className="lg:col-span-1">
              {byCategory.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-500">No patients yet.</p>
              ) : (
                <ul className="space-y-3">
                  {byCategory.map((c) => (
                    <li key={c._id}>
                      <Link to={`${base}/patients?category=${c._id}`} className="group block">
                        <span className="flex justify-between gap-2 text-sm">
                          <span className="truncate text-slate-700 group-hover:text-brand-700 dark:text-slate-300 dark:group-hover:text-brand-300">{c.name}</span>
                          <span className="font-semibold text-ink tabular-nums dark:text-white">{c.patientCount}</span>
                        </span>
                        <span className="mt-1 block h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
                          <span className="block h-full rounded-full bg-brand-600 dark:bg-brand-400" style={{ width: `${(c.patientCount / maxCat) * 100}%` }} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <div className="space-y-6 lg:col-span-2">
              <AgentStatusBanner />
              <Panel title="Recent calls" actions={<Link to={`${base}/calls/history`} className="text-sm font-semibold text-brand-700 dark:text-brand-300">View all</Link>}>
                {loading ? (
                  <div className="space-y-2 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
                ) : s.recentCalls.length === 0 ? (
                  <EmptyState icon={PhoneForwarded} title="No calls yet" text="Forward patients to the AI agent from the Patients or Follow-ups page." />
                ) : (
                  <ul className="divide-y divide-slate-100 dark:divide-white/10">
                    {s.recentCalls.map((c) => (
                      <li key={c._id}>
                        <Link to={`${base}/calls/${c._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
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

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Recent patient activity" actions={<Link to={`${base}/patients`} className="text-sm font-semibold text-brand-700 dark:text-brand-300">All patients</Link>}>
              {loading ? (
                <div className="space-y-2 p-5">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-10 w-full" />)}</div>
              ) : s.recentPatients.length === 0 ? (
                <EmptyState icon={UsersRound} title="No patients yet" text="Add patients or import them from Excel." action={<Button size="sm" iconLeft={UserRoundPlus} onClick={() => setAddOpen(true)}>Add patient</Button>} />
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-white/10">
                  {s.recentPatients.map((p) => (
                    <li key={p._id}>
                      <Link to={`${base}/patients/${p._id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-ink dark:text-white">{p.name}</span>
                          <span className="text-xs text-slate-500">
                            {p.patientCode} · {p.category?.name} · updated {formatDateTime(p.updatedAt)}
                          </span>
                        </span>
                        <span className="hidden text-right text-sm sm:block">
                          <FollowUpCell date={p.nextFollowUpDate} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>

            <EnquiriesPanel onChanged={stats.reload} />
          </div>

          {isAdmin && s?.staff?.pending > 0 && (
            <Link to={`${base}/staff`} className="flex items-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100">
              <Hourglass className="size-5 shrink-0" aria-hidden="true" />
              <span className="flex-1">
                <strong>{s.staff.pending}</strong> receptionist registration{s.staff.pending === 1 ? ' is' : 's are'} waiting for your approval.
              </span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </>
      )}

      <PatientForm open={addOpen} patient={null} onClose={() => setAddOpen(false)} onSaved={stats.reload} />
    </div>
  );
}
