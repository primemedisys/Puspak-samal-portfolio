import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { PhoneCall, Search, X } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, FilterSelect, PageTitle, Pagination, Panel, inputClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import { listCalls } from '../../services/callService';
import { homeFor, useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { CALL_PURPOSE, CALL_STATUS, formatDuration } from '../constants';
import { formatPhone } from '../../utils/cn';

const dateTime = (iso) => {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata' }),
    time: d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }),
  };
};

/** Columns shared by the call queue and the call history. */
export function useCallColumns() {
  const { user } = useAuth();
  const base = homeFor(user.role);
  return [
    {
      key: 'patient',
      header: 'Patient',
      render: (c) => (
        <span className="leading-tight">
          <Link to={`${base}/calls/${c._id}`} className="block font-semibold text-ink hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
            {c.patientName}
          </Link>
          <span className="text-xs text-slate-500">{formatPhone(c.patientPhone)}</span>
        </span>
      ),
    },
    {
      key: 'when',
      header: 'Date & time',
      hideBelow: 'md',
      render: (c) => {
        const { date, time } = dateTime(c.startedAt || c.createdAt);
        return (
          <span className="leading-tight">
            <span className="block">{date}</span>
            <span className="text-xs text-slate-500">{time}</span>
          </span>
        );
      },
    },
    { key: 'duration', header: 'Duration', hideBelow: 'md', render: (c) => formatDuration(c.durationSec) },
    { key: 'purpose', header: 'Call type', hideBelow: 'lg', render: (c) => CALL_PURPOSE[c.purpose] },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge kind="call" status={c.status} /> },
    {
      key: 'agent',
      header: 'AI agent',
      hideBelow: 'xl',
      render: (c) =>
        c.pythonCallId ? (
          <span className="text-xs text-accent-700 dark:text-accent-300">Accepted · {c.pythonCallId}</span>
        ) : (
          <span className="line-clamp-2 max-w-[16rem] text-xs text-slate-500">{c.failureReason || 'Not sent yet'}</span>
        ),
    },
  ];
}

export default function CallHistory() {
  usePageTitle('Call History');
  const { user } = useAuth();
  const base = homeFor(user.role);
  const navigate = useNavigate();
  const columns = useCallColumns();

  const [params] = useSearchParams();
  const [status, setStatus] = useState(() => (CALL_STATUS[params.get('status')] ? params.get('status') : ''));
  const [purpose, setPurpose] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [page, setPage] = useState(1);

  const query = { status, purpose, from, to, search, page, limit: 25 };
  const { data, loading, error, reload } = useApi(() => listCalls(query), [JSON.stringify(query)]);
  const reset = (fn) => (v) => {
    fn(v);
    setPage(1);
  };
  const hasFilters = status || purpose || from || to || search;

  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle title="Call history" description="Every call sent to the AI agent, with its result. Open a call for its transcript and summary." />
      <Panel>
        <div className="grid gap-3 border-b border-slate-100 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto_auto_auto] dark:border-white/10">
          <label className="relative block">
            <span className="sr-only">Search calls</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => reset(setSearchInput)(e.target.value)}
              placeholder="Patient name or phone"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
            />
          </label>
          <FilterSelect label="Status" value={status} onChange={reset(setStatus)} options={[{ value: '', label: 'Any status' }, ...Object.entries(CALL_STATUS).map(([value, label]) => ({ value, label }))]} className="lg:w-40" />
          <FilterSelect label="Call type" value={purpose} onChange={reset(setPurpose)} options={[{ value: '', label: 'Any type' }, ...Object.entries(CALL_PURPOSE).map(([value, label]) => ({ value, label }))]} className="lg:w-48" />
          <label>
            <span className="sr-only">From date</span>
            <input type="date" value={from} onChange={(e) => reset(setFrom)(e.target.value)} className={`${inputClass()} !h-10`} aria-label="From date" />
          </label>
          <label>
            <span className="sr-only">To date</span>
            <input type="date" value={to} onChange={(e) => reset(setTo)(e.target.value)} className={`${inputClass()} !h-10`} aria-label="To date" />
          </label>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              iconLeft={X}
              onClick={() => {
                setStatus('');
                setPurpose('');
                setFrom('');
                setTo('');
                setSearchInput('');
                setPage(1);
              }}
            >
              Clear
            </Button>
          )}
        </div>
        <DataTable
          caption="Call history"
          columns={columns}
          rows={data?.items}
          loading={loading}
          error={error}
          onRetry={reload}
          onRowClick={(c) => navigate(`${base}/calls/${c._id}`)}
          empty={<EmptyState icon={PhoneCall} title={hasFilters ? 'No calls match these filters' : 'No calls yet'} text={hasFilters ? 'Try different filters.' : 'Calls appear here after patients are forwarded to the AI agent.'} />}
        />
        <Pagination pagination={data?.pagination} onPage={setPage} />
      </Panel>
    </div>
  );
}
