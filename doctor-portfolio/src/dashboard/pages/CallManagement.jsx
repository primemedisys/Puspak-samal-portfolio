import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CircleCheck, CircleX, Clock3, History, LoaderCircle, PhoneForwarded, PhoneMissed, RefreshCw } from 'lucide-react';
import DataTable from '../components/DataTable';
import AgentStatusBanner from '../components/AgentStatusBanner';
import { EmptyState, PageTitle, Pagination, Panel } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import { listCalls } from '../../services/callService';
import { homeFor, useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { todayInput } from '../constants';
import { useCallColumns } from './CallHistory';
import { cn } from '../../utils/cn';

const VIEWS = [
  { value: 'active', label: 'In queue', status: 'queued,processing' },
  { value: 'completed', label: 'Completed today', status: 'completed', today: true },
  { value: 'failed', label: 'Failed today', status: 'failed,no_answer,cancelled', today: true },
];

const POLL_MS = 15000;

export default function CallManagement() {
  usePageTitle('Call Management');
  const { user } = useAuth();
  const base = homeFor(user.role);
  const navigate = useNavigate();
  const columns = useCallColumns();
  const [view, setView] = useState(VIEWS[0]);
  const [page, setPage] = useState(1);

  const today = todayInput();
  const query = { status: view.status, page, limit: 25, ...(view.today && { from: today, to: today }) };
  const { data, loading, error, reload } = useApi(() => listCalls(query), [JSON.stringify(query)]);
  // Today's counts for the summary tiles (status counts ignore the status filter).
  const todayCounts = useApi(() => listCalls({ from: today, to: today, limit: 1 }), [data]);
  const activeCounts = useApi(() => listCalls({ limit: 1 }), [data]);

  const queued = activeCounts.data?.counts.queued ?? 0;
  const processing = activeCounts.data?.counts.processing ?? 0;
  const c = todayCounts.data?.counts;

  // While calls are in progress, refresh from Express every 15 s (the frontend never talks to Python directly).
  useEffect(() => {
    if (!queued && !processing) return undefined;
    const id = setInterval(reload, POLL_MS);
    return () => clearInterval(id);
  }, [queued, processing, reload]);

  const tiles = [
    { label: 'Queued', value: queued, icon: Clock3 },
    { label: 'In progress', value: processing, icon: LoaderCircle },
    { label: 'Completed today', value: c?.completed, icon: CircleCheck },
    { label: 'Failed / no answer today', value: c ? c.failed + c.no_answer : undefined, icon: c && c.failed + c.no_answer ? CircleX : PhoneMissed },
  ];

  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle
        title="Call management"
        description="Calls waiting for or being handled by the AI agent. This page refreshes automatically while calls are in progress."
        actions={
          <>
            <Button variant="secondary" iconLeft={History} to={`${base}/calls/history`}>
              Call history
            </Button>
            <Button iconLeft={PhoneForwarded} to={`${base}/patients?followUp=due`}>
              Select patients to call
            </Button>
          </>
        }
      />

      <AgentStatusBanner />

      <dl className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <div key={t.label} className="card flex items-center gap-4 p-5">
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300">
              <t.icon className="size-5" aria-hidden="true" />
            </span>
            <div>
              <dt className="text-xs text-slate-500">{t.label}</dt>
              <dd className="text-2xl font-bold text-ink dark:text-white">{t.value ?? '—'}</dd>
            </div>
          </div>
        ))}
      </dl>

      <Panel
        className="mt-6"
        title={
          <span className="flex gap-1" role="tablist" aria-label="Queue view">
            {VIEWS.map((v) => {
              const active = view.value === v.value;
              return (
                <button
                  key={v.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setView(v);
                    setPage(1);
                  }}
                  className={cn('relative rounded-xl px-3 py-1.5 text-sm font-semibold', active ? 'text-white' : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white')}
                >
                  {active && <motion.span layoutId="cm-tab" className="absolute inset-0 rounded-xl bg-brand-600" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className="relative">{v.label}</span>
                </button>
              );
            })}
          </span>
        }
        actions={
          <Button variant="ghost" size="sm" iconLeft={RefreshCw} onClick={reload} disabled={loading} className={cn(loading && '[&_svg]:animate-spin')}>
            Refresh
          </Button>
        }
      >
        <DataTable
          caption="Call queue"
          columns={columns}
          rows={data?.items}
          loading={loading}
          error={error}
          onRetry={reload}
          onRowClick={(row) => navigate(`${base}/calls/${row._id}`)}
          empty={
            <EmptyState
              icon={view.value === 'active' ? Clock3 : view.value === 'completed' ? CircleCheck : CircleX}
              title={view.value === 'active' ? 'No calls in the queue' : view.value === 'completed' ? 'No completed calls today' : 'No failed calls today'}
              text={view.value === 'active' ? 'Select patients on the Patients or Follow-ups page and forward them to the AI agent.' : undefined}
            />
          }
        />
        <Pagination pagination={data?.pagination} onPage={setPage} />
      </Panel>
    </div>
  );
}
