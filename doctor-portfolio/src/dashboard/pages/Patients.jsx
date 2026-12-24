import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Ban, Eye, FileSpreadsheet, LoaderCircle, Pencil, PhoneForwarded, Search, UserRoundPlus, UsersRound, X } from 'lucide-react';
import DataTable from '../components/DataTable';
import StatusBadge from '../components/StatusBadge';
import PatientForm from '../components/PatientForm';
import ImportDialog from '../components/ImportDialog';
import BulkCallDialog from '../components/BulkCallDialog';
import { EmptyState, FilterSelect, PageTitle, Pagination, Panel } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi, { useDebouncedValue } from '../../hooks/useApi';
import useCategories from '../useCategories';
import { listPatientIds, listPatients } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { FOLLOW_UP_FILTERS, GENDER, LAST_CALL_STATUS, dueLabel, formatDay } from '../constants';
import { cn, formatPhone } from '../../utils/cn';

const MAX_BULK = 200;
const FILTER_KEYS = ['search', 'category', 'followUp', 'lastCallStatus', 'gender', 'doNotCall', 'sort', 'page'];

const DUE_TONES = {
  overdue: 'text-red-600 dark:text-red-400',
  today: 'text-amber-700 dark:text-amber-300',
  soon: 'text-brand-700 dark:text-brand-300',
  later: 'text-slate-500',
};

export function FollowUpCell({ date }) {
  if (!date) return <span className="text-slate-400">—</span>;
  const due = dueLabel(date);
  return (
    <span className="leading-tight">
      <span className="block text-ink dark:text-slate-200">{formatDay(date)}</span>
      <span className={cn('text-xs font-semibold', DUE_TONES[due.tone])}>{due.text}</span>
    </span>
  );
}

export default function Patients() {
  usePageTitle('Patients');
  const { user } = useAuth();
  const base = homeFor(user.role);
  const navigate = useNavigate();
  const toast = useToast();
  const { categories, active } = useCategories();
  const [params, setParams] = useSearchParams();

  const filters = Object.fromEntries(FILTER_KEYS.map((k) => [k, params.get(k) || '']));
  const [searchInput, setSearchInput] = useState(filters.search);
  const search = useDebouncedValue(searchInput);

  // Write filters to the URL so views can be bookmarked and linked from the overview.
  const setFilter = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next, { replace: true });
  };
  // Debounced search box → URL.
  useEffect(() => {
    if (search !== (params.get('search') || '')) setFilter('search', search);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);
  // URL changed elsewhere (top-bar search, "Clear") → search box.
  const urlSearch = params.get('search') || '';
  useEffect(() => {
    // Skip our own writes (URL already equals the debounced box value).
    if (urlSearch !== search) setSearchInput(urlSearch);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlSearch]);

  const query = { ...filters, search: filters.search, sort: filters.sort || '-createdAt', page: filters.page || 1, limit: 25 };
  const queryKey = JSON.stringify(query);
  const { data, loading, error, reload } = useApi(() => listPatients(query), [queryKey]);
  const rows = data?.items || [];

  // Selection survives paging and filtering: id → patient object (null when selected via "select all").
  const [selected, setSelected] = useState(() => new Map());
  const [selectingAll, setSelectingAll] = useState(false);
  const [form, setForm] = useState({ open: false, patient: null });
  const [importOpen, setImportOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);

  const isSelected = (p) => selected.has(p._id);
  const toggle = (p) =>
    setSelected((m) => {
      const n = new Map(m);
      if (n.has(p._id)) n.delete(p._id);
      else n.set(p._id, p);
      return n;
    });
  const allOnPage = rows.length > 0 && rows.every(isSelected);
  const togglePage = () =>
    setSelected((m) => {
      const n = new Map(m);
      rows.forEach((p) => (allOnPage ? n.delete(p._id) : n.set(p._id, p)));
      return n;
    });

  const selectAllFiltered = async () => {
    setSelectingAll(true);
    try {
      const res = await listPatientIds({ ...filters, page: undefined, sort: undefined });
      setSelected((m) => {
        const n = new Map(m);
        res.ids.forEach((id) => !n.has(id) && n.set(id, null));
        return n;
      });
      if (res.capped) toast.info('Selected the first 1,000 matching patients.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSelectingAll(false);
    }
  };

  // Rows on the current page fill in details for ids selected via "select all".
  const selectedPatients = useMemo(() => {
    const byId = new Map(rows.map((r) => [r._id, r]));
    return [...selected.entries()].map(([id, p]) => p || byId.get(id)).filter(Boolean);
  }, [selected, rows]);
  const selectedIds = [...selected.keys()];
  const total = data?.pagination.total ?? 0;

  const categoryOptions = [{ value: '', label: 'All categories' }, ...categories.map((c) => ({ value: c._id, label: c.isActive ? c.name : `${c.name} (inactive)` }))];

  const columns = [
    {
      key: 'name',
      header: 'Patient',
      sortKey: 'name',
      render: (p) => (
        <span className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-xs font-bold text-white">
            {p.name.charAt(0).toUpperCase()}
          </span>
          <span className="min-w-0 leading-tight">
            <Link to={`${base}/patients/${p._id}`} className="block truncate font-semibold text-ink hover:text-brand-700 dark:text-white dark:hover:text-brand-300">
              {p.name}
            </Link>
            <span className="text-xs text-slate-500">
              {p.patientCode} · {formatPhone(p.phone)}
            </span>
          </span>
          {p.doNotCall && (
            <span title="Do not call automatically" className="text-red-500">
              <Ban className="size-4" aria-label="Do not call" />
            </span>
          )}
        </span>
      ),
    },
    { key: 'category', header: 'Category', hideBelow: 'md', render: (p) => <span className="text-slate-700 dark:text-slate-300">{p.category?.name || '—'}</span> },
    {
      key: 'treatment',
      header: 'Treatment',
      hideBelow: 'lg',
      render: (p) => <span className="line-clamp-2 text-slate-600 dark:text-slate-400">{p.treatmentCategory || p.surgery?.name || '—'}</span>,
    },
    { key: 'followUp', header: 'Next follow-up', sortKey: 'nextFollowUpDate', render: (p) => <FollowUpCell date={p.nextFollowUpDate} /> },
    { key: 'lastCall', header: 'Last call', hideBelow: 'md', render: (p) => <StatusBadge kind="lastCall" status={p.lastCallStatus} /> },
    {
      key: 'actions',
      header: <span className="sr-only">Actions</span>,
      className: 'w-24 text-right',
      render: (p) => (
        <span className="flex justify-end gap-1">
          <Link to={`${base}/patients/${p._id}`} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-ink dark:hover:bg-white/5 dark:hover:text-white" aria-label={`View ${p.name}`}>
            <Eye className="size-4" />
          </Link>
          <button type="button" onClick={() => setForm({ open: true, patient: p })} className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-ink dark:hover:bg-white/5 dark:hover:text-white" aria-label={`Edit ${p.name}`}>
            <Pencil className="size-4" />
          </button>
        </span>
      ),
    },
  ];

  const hasFilters = FILTER_KEYS.some((k) => k !== 'sort' && k !== 'page' && filters[k]);

  return (
    <div className="mx-auto max-w-7xl pb-24">
      <PageTitle
        title="Patients"
        description="Search, filter and select patients. Forward selected patients to the AI agent for follow-up calls."
        actions={
          <>
            <Button variant="secondary" iconLeft={FileSpreadsheet} onClick={() => setImportOpen(true)}>
              Import
            </Button>
            <Button iconLeft={UserRoundPlus} onClick={() => setForm({ open: true, patient: null })} disabled={!active.length}>
              Add patient
            </Button>
          </>
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center dark:border-white/10">
          <label className="relative block flex-1">
            <span className="sr-only">Search patients</span>
            <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, patient ID, phone or treatment"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-4 pl-10 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-900"
            />
          </label>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:flex">
            <FilterSelect label="Follow-up" value={filters.followUp} onChange={(v) => setFilter('followUp', v)} options={FOLLOW_UP_FILTERS} className="lg:w-44" />
            <FilterSelect label="Category" value={filters.category} onChange={(v) => setFilter('category', v)} options={categoryOptions} className="lg:w-48" />
            <FilterSelect
              label="Last call"
              value={filters.lastCallStatus}
              onChange={(v) => setFilter('lastCallStatus', v)}
              options={[{ value: '', label: 'Any call status' }, ...Object.entries(LAST_CALL_STATUS).map(([value, label]) => ({ value, label }))]}
              className="lg:w-40"
            />
            <FilterSelect
              label="Gender"
              value={filters.gender}
              onChange={(v) => setFilter('gender', v)}
              options={[{ value: '', label: 'Any gender' }, ...Object.entries(GENDER).map(([value, label]) => ({ value, label }))]}
              className="lg:w-36"
            />
          </div>
          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              iconLeft={X}
              onClick={() => {
                setSearchInput('');
                setParams(new URLSearchParams(), { replace: true });
              }}
            >
              Clear
            </Button>
          )}
        </div>

        <AnimatePresence>
          {allOnPage && total > rows.length && selected.size < total && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <p className="flex flex-wrap items-center justify-center gap-2 bg-brand-50 px-4 py-2.5 text-sm text-brand-800 dark:bg-brand-500/10 dark:text-brand-200">
                All {rows.length} patients on this page are selected.
                <button type="button" onClick={selectAllFiltered} disabled={selectingAll} className="inline-flex items-center gap-1 font-semibold underline">
                  {selectingAll && <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />}
                  Select all {total} matching patients
                </button>
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <DataTable
          caption="Patients"
          columns={columns}
          rows={rows}
          loading={loading}
          error={error}
          onRetry={reload}
          sort={{ value: query.sort, onChange: (v) => setFilter('sort', v) }}
          selection={{ isSelected, onToggle: toggle, allOnPage, someOnPage: rows.some(isSelected), onTogglePage: togglePage }}
          onRowClick={(p) => navigate(`${base}/patients/${p._id}`)}
          empty={
            hasFilters ? (
              <EmptyState icon={Search} title="No patients match these filters" text="Try a different search or clear the filters." />
            ) : (
              <EmptyState
                icon={UsersRound}
                title="No patients yet"
                text="Add patients one by one or import them from an Excel / CSV file."
                action={
                  <Button size="sm" iconLeft={UserRoundPlus} onClick={() => setForm({ open: true, patient: null })}>
                    Add the first patient
                  </Button>
                }
              />
            )
          }
        />
        <Pagination pagination={data?.pagination} onPage={(p) => setFilter('page', String(p))} />
      </Panel>

      {/* Bulk action bar */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 30 }}
            className="fixed inset-x-4 bottom-4 z-30 mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-3 pl-5 text-white shadow-2xl lg:left-[calc(16rem+1rem)] dark:bg-slate-800"
            role="region"
            aria-label="Selected patients"
          >
            <p className="text-sm">
              <strong>{selected.size}</strong> selected
              {selected.size > MAX_BULK && <span className="ml-2 text-amber-300">· up to {MAX_BULK} can be forwarded at once</span>}
            </p>
            <div className="flex gap-2">
              <Button variant="light" size="sm" onClick={() => setSelected(new Map())}>
                Clear
              </Button>
              <Button variant="accent" size="sm" iconLeft={PhoneForwarded} disabled={selected.size > MAX_BULK} onClick={() => setBulkOpen(true)}>
                Forward to AI agent
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <PatientForm open={form.open} patient={form.patient} onClose={() => setForm({ open: false, patient: null })} onSaved={reload} />
      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onImported={reload} />
      <BulkCallDialog
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        patientIds={selectedIds}
        patients={selectedPatients}
        basePath={base}
        onDone={(res) => {
          if (res) setSelected(new Map());
          reload();
        }}
      />
    </div>
  );
}
