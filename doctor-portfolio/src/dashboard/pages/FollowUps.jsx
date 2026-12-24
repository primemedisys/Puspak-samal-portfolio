import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CalendarClock, Check, CircleX, LoaderCircle, PhoneForwarded, Search } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import BulkCallDialog from '../components/BulkCallDialog';
import Modal from '../../components/common/Modal';
import { EmptyState, Field, FilterSelect, PageTitle, Pagination, Panel, inputClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import useCategories from '../useCategories';
import { listFollowUps, updateFollowUp } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { FOLLOW_UP_TYPE, formatDay, toDateInput } from '../constants';
import { FollowUpCell } from './Patients';
import { cn, formatPhone } from '../../utils/cn';

const TABS = [
  { value: 'due', label: 'Due now', params: { date: 'due' } },
  { value: 'today', label: 'Today', params: { date: 'today' } },
  { value: 'overdue', label: 'Overdue', params: { date: 'overdue' } },
  { value: 'week', label: 'Next 7 days', params: { date: 'week' } },
  { value: 'upcoming', label: 'Upcoming', params: { date: 'upcoming' } },
  { value: 'done', label: 'Completed', params: { status: 'done' } },
  { value: 'missed', label: 'Missed', params: { status: 'missed' } },
];

export default function FollowUps() {
  usePageTitle('Follow-ups');
  const { user } = useAuth();
  const base = homeFor(user.role);
  const toast = useToast();
  const { categories } = useCategories();
  const [params, setParams] = useSearchParams();
  const tab = TABS.find((t) => t.value === params.get('tab')) || TABS[0];
  const [category, setCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const search = useDebouncedValue(searchInput);
  const [page, setPage] = useState(1);

  const query = { ...tab.params, category, search, page, limit: 50 };
  const { data, loading, error, reload } = useApi(() => listFollowUps(query), [JSON.stringify(query)]);
  const rows = data?.items || [];

  const [selected, setSelected] = useState(() => new Map());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [reschedule, setReschedule] = useState(null); // { followUp, date }

  const pendingTab = Boolean(tab.params.date);
  const callable = (f) => f.status === 'pending' && f.patient && !f.patient.doNotCall;

  const setTab = (value) => {
    setParams(value === 'due' ? {} : { tab: value }, { replace: true });
    setPage(1);
    setSelected(new Map());
  };

  const act = async (f, payload, okMessage) => {
    setBusyId(f._id);
    try {
      const res = await updateFollowUp(f._id, payload);
      toast.success(okMessage || res.message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const isSelected = (f) => selected.has(f.patient?._id);
  const toggle = (f) =>
    setSelected((m) => {
      const n = new Map(m);
      if (n.has(f.patient._id)) n.delete(f.patient._id);
      else n.set(f.patient._id, f.patient);
      return n;
    });
  const selectableRows = rows.filter(callable);
  const allOnPage = selectableRows.length > 0 && selectableRows.every(isSelected);
  const togglePage = () =>
    setSelected((m) => {
      const n = new Map(m);
      selectableRows.forEach((f) => (allOnPage ? n.delete(f.patient._id) : n.set(f.patient._id, f.patient)));
      return n;
    });

  const selectedPatients = useMemo(() => [...selected.values()], [selected]);

  const columns = [
    {
      key: 'patient',
      header: 'Patient',
      render: (f) =>
        f.patient ? (
          <span className="leading-tight">
            <Link to={`${base}/patients/${f.patient._id}`} className="block font-semibold text-ink hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
              {f.patient.name}
            </Link>
            <span className="text-xs text-slate-500">
              {f.patient.patientCode} · {formatPhone(f.patient.phone)}
            </span>
          </span>
        ) : (
          <span className="text-slate-400">Patient removed</span>
        ),
    },
    { key: 'category', header: 'Category', hideBelow: 'lg', render: (f) => f.patient?.category?.name || '—' },
    { key: 'due', header: 'Due', render: (f) => (f.status === 'pending' ? <FollowUpCell date={f.dueDate} /> : <span>{formatDay(f.dueDate)}</span>) },
    { key: 'type', header: 'Type', hideBelow: 'md', render: (f) => FOLLOW_UP_TYPE[f.type] },
    { key: 'lastCall', header: 'Last call', hideBelow: 'md', render: (f) => (f.patient ? <StatusBadge kind="lastCall" status={f.patient.lastCallStatus} /> : null) },
    { key: 'status', header: 'Status', render: (f) => <StatusBadge kind="followUp" status={f.status} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'text-right',
      render: (f) =>
        f.status === 'pending' ? (
          <span className="flex justify-end gap-1">
            <Button size="sm" variant="secondary" iconLeft={busyId === f._id ? LoaderCircle : Check} disabled={busyId === f._id} onClick={() => act(f, { status: 'done' })}>
              Done
            </Button>
            <Button size="sm" variant="ghost" iconLeft={CalendarClock} onClick={() => setReschedule({ followUp: f, date: toDateInput(f.dueDate) })} aria-label={`Reschedule follow-up for ${f.patient?.name}`}>
              <span className="hidden xl:inline">Reschedule</span>
            </Button>
            <Button size="sm" variant="ghost" iconLeft={CircleX} disabled={busyId === f._id} onClick={() => act(f, { status: 'missed' })} aria-label={`Mark follow-up for ${f.patient?.name} as missed`}>
              <span className="hidden xl:inline">Missed</span>
            </Button>
          </span>
        ) : null,
    },
  ];

  return (
    <div className="mx-auto max-w-7xl pb-24">
      <PageTitle
        title="Follow-ups"
        description="Patients due for a follow-up call or visit. Select patients due now and forward them to the AI agent."
        actions={
          <Button variant="secondary" to={`${base}/patients?followUp=due`} iconLeft={Search}>
            Find in patients
          </Button>
        }
      />

      <div className="mb-4 flex gap-1 overflow-x-auto rounded-2xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden bg-white p-1 ring-1 ring-slate-200 dark:bg-slate-900 dark:ring-white/10" role="tablist" aria-label="Follow-up view">
        {TABS.map((t) => {
          const active = tab.value === t.value;
          return (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.value)}
              className={cn('relative shrink-0 rounded-xl px-3.5 py-2 text-sm font-semibold whitespace-nowrap', active ? 'text-white' : 'text-slate-600 hover:text-ink dark:text-slate-400 dark:hover:text-white')}
            >
              {active && <motion.span layoutId="fu-tab" className="absolute inset-0 rounded-xl bg-brand-600" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
              <span className="relative">{t.label}</span>
            </button>
          );
        })}
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row dark:border-white/10">
          <label className="relative block flex-1">
            <span className="sr-only">Search follow-ups by patient</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search patient name, ID or phone"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
            />
          </label>
          <FilterSelect
            label="Category"
            value={category}
            onChange={(v) => {
              setCategory(v);
              setPage(1);
            }}
            options={[{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c._id, label: c.name }))]}
            className="sm:w-56"
          />
        </div>
        <DataTable
          caption="Follow-ups"
          columns={columns}
          rows={rows}
          loading={loading}
          error={error}
          onRetry={reload}
          selection={pendingTab ? { isSelected, onToggle: toggle, canSelect: callable, allOnPage, someOnPage: rows.some(isSelected), onTogglePage: togglePage } : undefined}
          empty={<EmptyState icon={CalendarClock} title={`No ${tab.label.toLowerCase()} follow-ups`} text={pendingTab ? 'Nothing is due in this view.' : 'Nothing to show here yet.'} />}
        />
        <Pagination pagination={data?.pagination} onPage={setPage} />
      </Panel>

      {selected.size > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-3xl items-center justify-between gap-3 rounded-2xl bg-ink p-3 pl-5 text-white shadow-2xl lg:left-[calc(16rem+1rem)] dark:bg-slate-800"
        >
          <p className="text-sm">
            <strong>{selected.size}</strong> patient{selected.size === 1 ? '' : 's'} selected
          </p>
          <div className="flex gap-2">
            <Button variant="light" size="sm" onClick={() => setSelected(new Map())}>
              Clear
            </Button>
            <Button variant="accent" size="sm" iconLeft={PhoneForwarded} disabled={selected.size > 200} onClick={() => setBulkOpen(true)}>
              Forward to AI agent
            </Button>
          </div>
        </motion.div>
      )}

      <BulkCallDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        patientIds={[...selected.keys()]}
        patients={selectedPatients}
        basePath={base}
        onDone={(res) => {
          if (res) setSelected(new Map());
          reload();
        }}
      />

      <Modal
        open={Boolean(reschedule)}
        onClose={() => setReschedule(null)}
        size="sm"
        title="Reschedule follow-up"
        description={reschedule?.followUp.patient?.name}
        footer={
          <>
            <Button variant="secondary" onClick={() => setReschedule(null)}>
              Cancel
            </Button>
            <Button
              disabled={!reschedule?.date}
              onClick={async () => {
                await act(reschedule.followUp, { dueDate: reschedule.date }, 'Follow-up rescheduled.');
                setReschedule(null);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        <Field label="New due date" htmlFor="rs-date">
          <input id="rs-date" type="date" className={inputClass()} value={reschedule?.date || ''} onChange={(e) => setReschedule((r) => ({ ...r, date: e.target.value }))} />
        </Field>
      </Modal>
    </div>
  );
}
