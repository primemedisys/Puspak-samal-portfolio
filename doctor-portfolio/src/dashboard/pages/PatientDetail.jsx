import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArchiveRestore, ArrowLeft, Ban, CalendarPlus, Check, CircleX, LoaderCircle, Pencil, Phone, PhoneForwarded, X } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import PatientForm from '../components/PatientForm';
import BulkCallDialog from '../components/BulkCallDialog';
import ConfirmDialog from '../components/ConfirmDialog';
import { EmptyState, ErrorState, Field, Panel, Skeleton, inputClass } from '../components/ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import { archivePatient, createFollowUp, getPatient, restorePatient, updateFollowUp } from '../../services/patientService';
import { getErrorMessage } from '../../services/api';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import usePageTitle from '../../hooks/usePageTitle';
import { CALL_PURPOSE, FOLLOW_UP_TYPE, GENDER, LANGUAGE, formatDay, formatDuration, todayInput } from '../constants';
import { FollowUpCell } from './Patients';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="mt-0.5 text-sm text-ink dark:text-slate-200">{children || '—'}</dd>
    </div>
  );
}

function AddFollowUp({ patientId, onAdded }) {
  const toast = useToast();
  const [values, setValues] = useState({ dueDate: todayInput(), type: 'call', notes: '' });
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await createFollowUp({ patient: patientId, ...values, notes: values.notes.trim() || undefined });
      toast.success(res.message);
      setValues((v) => ({ ...v, notes: '' }));
      onAdded();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };
  return (
    <form onSubmit={submit} className="grid gap-3 border-b border-slate-100 p-5 sm:grid-cols-[auto_auto_1fr_auto] sm:items-end dark:border-white/10">
      <Field label="Due date" htmlFor="fu-date">
        <input id="fu-date" type="date" required className={inputClass()} value={values.dueDate} onChange={(e) => setValues((v) => ({ ...v, dueDate: e.target.value }))} />
      </Field>
      <Field label="Type" htmlFor="fu-type">
        <select id="fu-type" className={inputClass()} value={values.type} onChange={(e) => setValues((v) => ({ ...v, type: e.target.value }))}>
          {Object.entries(FOLLOW_UP_TYPE).map(([v, l]) => (
            <option key={v} value={v}>
              {l}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Note" optional htmlFor="fu-notes">
        <input id="fu-notes" className={inputClass()} value={values.notes} maxLength={1000} onChange={(e) => setValues((v) => ({ ...v, notes: e.target.value }))} />
      </Field>
      <Button type="submit" iconLeft={busy ? LoaderCircle : CalendarPlus} disabled={busy || !values.dueDate} className={cn(busy && '[&_svg]:animate-spin')}>
        Schedule
      </Button>
    </form>
  );
}

export default function PatientDetail() {
  const { id } = useParams();
  const { user, isAdmin } = useAuth();
  const base = homeFor(user.role);
  const navigate = useNavigate();
  const toast = useToast();
  const { data, loading, error, reload } = useApi(() => getPatient(id), [id]);
  const patient = data?.patient;
  usePageTitle(patient?.name || 'Patient');

  const [editOpen, setEditOpen] = useState(false);
  const [callOpen, setCallOpen] = useState(false);
  const [confirm, setConfirm] = useState(null); // 'archive'
  const [busyFollowUp, setBusyFollowUp] = useState(null);

  const setFollowUpStatus = async (f, status) => {
    setBusyFollowUp(f._id);
    try {
      const res = await updateFollowUp(f._id, { status });
      toast.success(res.message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyFollowUp(null);
    }
  };

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !patient) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const archived = Boolean(patient.archivedAt);

  return (
    <div className="mx-auto max-w-6xl">
      <Link to={`${base}/patients`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700 dark:text-slate-400 dark:hover:text-brand-300">
        <ArrowLeft className="size-4" aria-hidden="true" /> Patients
      </Link>

      <div className="card mb-6 flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-500 text-xl font-bold text-white">
            {patient.name.charAt(0).toUpperCase()}
          </span>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold">{patient.name}</h1>
            <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
              <span>{patient.patientCode}</span>
              <a href={`tel:${patient.phone}`} className="inline-flex items-center gap-1 hover:text-brand-700 dark:hover:text-brand-300">
                <Phone className="size-3.5" aria-hidden="true" /> {formatPhone(patient.phone)}
              </a>
              <span>{patient.category?.name}</span>
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <StatusBadge kind="lastCall" status={patient.lastCallStatus} />
              {patient.doNotCall && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-200 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30">
                  <Ban className="size-3.5" aria-hidden="true" /> Do not call
                </span>
              )}
              {archived && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-white/5 dark:text-slate-300">
                  <Archive className="size-3.5" aria-hidden="true" /> Archived {formatDay(patient.archivedAt)}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!archived && (
            <>
              <Button variant="secondary" iconLeft={Pencil} onClick={() => setEditOpen(true)}>
                Edit
              </Button>
              <Button variant="accent" iconLeft={PhoneForwarded} onClick={() => setCallOpen(true)} disabled={patient.doNotCall || ['queued', 'processing'].includes(patient.lastCallStatus)}>
                Forward to AI agent
              </Button>
            </>
          )}
          {isAdmin &&
            (archived ? (
              <Button
                variant="secondary"
                iconLeft={ArchiveRestore}
                onClick={async () => {
                  try {
                    const res = await restorePatient(patient._id);
                    toast.success(res.message);
                    reload();
                  } catch (err) {
                    toast.error(getErrorMessage(err));
                  }
                }}
              >
                Restore
              </Button>
            ) : (
              <Button variant="ghost" iconLeft={Archive} onClick={() => setConfirm('archive')} className="text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10">
                Archive
              </Button>
            ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Details" className="lg:col-span-1" bodyClassName="p-5">
          <dl className="grid grid-cols-2 gap-4">
            <Info label="Age">{patient.age !== undefined && patient.age !== null ? `${patient.age} years` : null}</Info>
            <Info label="Gender">{GENDER[patient.gender]}</Info>
            <Info label="Date of birth">{patient.dateOfBirth && formatDay(patient.dateOfBirth)}</Info>
            <Info label="Call language">{LANGUAGE[patient.preferredLanguage]}</Info>
            <div className="col-span-2">
              <Info label="Treatment / diagnosis">{patient.treatmentCategory}</Info>
            </div>
            <Info label="Surgery">{patient.surgery?.name}</Info>
            <Info label="Surgery date">{patient.surgery?.date && formatDay(patient.surgery.date)}</Info>
            {patient.surgery?.notes && (
              <div className="col-span-2">
                <Info label="Surgery notes">{patient.surgery.notes}</Info>
              </div>
            )}
            <Info label="Appointment">{patient.appointmentDate && formatDay(patient.appointmentDate)}</Info>
            <Info label="Next follow-up">{patient.nextFollowUpDate && <FollowUpCell date={patient.nextFollowUpDate} />}</Info>
            <div className="col-span-2">
              <Info label="Notes">{patient.notes && <span className="whitespace-pre-line">{patient.notes}</span>}</Info>
            </div>
            <Info label="Added">{formatDateTime(patient.createdAt)}{patient.createdBy && ` by ${patient.createdBy.name}`}</Info>
            <Info label="Last updated">{formatDateTime(patient.updatedAt)}{patient.updatedBy && ` by ${patient.updatedBy.name}`}</Info>
          </dl>
        </Panel>

        <div className="space-y-6 lg:col-span-2">
          <Panel title="Follow-ups">
            {!archived && <AddFollowUp patientId={patient._id} onAdded={reload} />}
            {data.followUps.length === 0 ? (
              <EmptyState icon={CalendarPlus} title="No follow-ups" text="Schedule a follow-up call or clinic visit above." />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {data.followUps.map((f) => (
                  <li key={f._id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink dark:text-white">
                        {formatDay(f.dueDate)} · {FOLLOW_UP_TYPE[f.type]} <StatusBadge kind="followUp" status={f.status} />
                      </p>
                      {f.notes && <p className="mt-0.5 text-sm text-slate-500">{f.notes}</p>}
                      {f.completedBy && <p className="mt-0.5 text-xs text-slate-400">Done by {f.completedBy.name} · {formatDateTime(f.completedAt)}</p>}
                    </div>
                    {f.status === 'pending' && !archived && (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="secondary" iconLeft={Check} disabled={busyFollowUp === f._id} onClick={() => setFollowUpStatus(f, 'done')}>
                          Done
                        </Button>
                        <Button size="sm" variant="ghost" iconLeft={CircleX} disabled={busyFollowUp === f._id} onClick={() => setFollowUpStatus(f, 'missed')}>
                          Missed
                        </Button>
                        <Button size="sm" variant="ghost" iconLeft={X} disabled={busyFollowUp === f._id} onClick={() => setFollowUpStatus(f, 'cancelled')} aria-label="Cancel follow-up">
                          <span className="sr-only">Cancel</span>
                        </Button>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Call history">
            {data.calls.length === 0 ? (
              <EmptyState icon={Phone} title="No calls yet" text="Calls placed by the AI agent for this patient will appear here." />
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-white/10">
                {data.calls.map((c) => (
                  <li key={c._id}>
                    <Link to={`${base}/calls/${c._id}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 hover:bg-slate-50 dark:hover:bg-white/[0.03]">
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-ink dark:text-white">{CALL_PURPOSE[c.purpose]}</span>
                        <span className="text-xs text-slate-500">
                          {formatDateTime(c.createdAt)} · {formatDuration(c.durationSec)}
                          {c.initiatedBy && ` · sent by ${c.initiatedBy.name}`}
                        </span>
                        {c.failureReason && <span className="mt-0.5 block text-xs text-red-600 dark:text-red-400">{c.failureReason}</span>}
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

      <PatientForm open={editOpen} patient={patient} onClose={() => setEditOpen(false)} onSaved={reload} />
      <BulkCallDialog open={callOpen} onClose={() => setCallOpen(false)} patientIds={[patient._id]} patients={[patient]} basePath={base} onDone={reload} />
      <ConfirmDialog
        open={confirm === 'archive'}
        title="Archive this patient?"
        message={`${patient.name} will be hidden from patient lists and pending follow-ups will be cancelled. Call history is kept and the record can be restored.`}
        confirmLabel="Archive patient"
        onClose={() => setConfirm(null)}
        onConfirm={async () => {
          try {
            const res = await archivePatient(patient._id);
            toast.success(res.message);
            setConfirm(null);
            navigate(`${base}/patients`);
          } catch (err) {
            toast.error(getErrorMessage(err));
          }
        }}
      />
    </div>
  );
}
