import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, AudioLines, Bot, FileText, LoaderCircle, Phone, PhoneForwarded, RefreshCw, TriangleAlert, UserRound } from 'lucide-react';
import StatusBadge from '../components/StatusBadge';
import { EmptyState, ErrorState, Panel, Skeleton } from '../components/ui';
import useApi from '../../hooks/useApi';
import { getCall, syncCall } from '../../services/callService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import BulkCallDialog from '../components/BulkCallDialog';
import Button from '../../components/ui/Button';
import { homeFor, useAuth } from '../../context/AuthContext';
import usePageTitle from '../../hooks/usePageTitle';
import { CALL_PURPOSE, FOLLOW_UP_TYPE, GENDER, formatDay, formatDuration } from '../constants';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-medium text-ink dark:text-slate-200">{children ?? '—'}</dd>
    </div>
  );
}

/** Plays the recording through the backend (login required); the AI service's address is never exposed. */
function RecordingPlayer({ callId }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <p role="alert" className="flex gap-2 text-sm text-red-700 dark:text-red-300">
        <TriangleAlert className="size-4 shrink-0" aria-hidden="true" /> The recording could not be loaded from the AI service. Try again later.
      </p>
    );
  }
  return (
    <div className="space-y-2">
      <audio
        controls
        preload="none"
        controlsList="nodownload"
        className="w-full"
        src={`${import.meta.env.VITE_API_URL}/calls/${callId}/recording`}
        onError={() => setFailed(true)}
      >
        Your browser cannot play this recording.
      </audio>
      <p className="flex items-center gap-1.5 text-xs text-slate-500">
        <AudioLines className="size-3.5" aria-hidden="true" /> Streamed securely for logged-in staff. Recordings contain patient health information.
      </p>
    </div>
  );
}

export default function CallDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const base = homeFor(user.role);
  const { data, loading, error, reload } = useApi(() => getCall(id), [id]);
  const call = data?.call;
  const toast = useToast();
  const [refreshing, setRefreshing] = useState(false);
  const [againOpen, setAgainOpen] = useState(false);

  const refreshStatus = async () => {
    setRefreshing(true);
    try {
      const res = await syncCall(id);
      toast.success(res.message);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setRefreshing(false);
    }
  };
  usePageTitle(call ? `Call – ${call.patientName}` : 'Call');

  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (loading && !call) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-8 w-72" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }

  const p = call.patient;
  const active = ['queued', 'processing'].includes(call.status);
  const hasTranscript = call.transcript?.length > 0;

  return (
    <div className="mx-auto max-w-6xl">
      <Link to={`${base}/calls/history`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-brand-700 dark:text-slate-400 dark:hover:text-brand-300">
        <ArrowLeft className="size-4" aria-hidden="true" /> Call history
      </Link>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Call with {call.patientName}</h1>
        <StatusBadge kind="call" status={call.status} />
        <div className="ml-auto flex flex-wrap gap-2">
          {active && call.pythonCallId && (
            <Button variant="secondary" size="sm" iconLeft={refreshing ? LoaderCircle : RefreshCw} disabled={refreshing} onClick={refreshStatus} className={cn(refreshing && '[&_svg]:animate-spin')}>
              Refresh status
            </Button>
          )}
          {!active && p && !p.archivedAt && (
            <Button size="sm" variant="accent" iconLeft={PhoneForwarded} disabled={p.doNotCall || ['queued', 'processing'].includes(p.lastCallStatus)} onClick={() => setAgainOpen(true)} title={p.doNotCall ? 'Patient opted out of automated calls' : undefined}>
              Call again
            </Button>
          )}
        </div>
      </div>

      {call.failureReason && (
        <div role="alert" className="mb-6 flex gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200">
          <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
          <p>
            <strong className="font-semibold">Why this call failed:</strong> {call.failureReason}
          </p>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Panel title="Patient" bodyClassName="px-5 py-3">
            {p ? (
              <dl className="divide-y divide-slate-100 dark:divide-white/10">
                <Row label="Name">
                  <Link to={`${base}/patients/${p._id}`} className="text-brand-700 hover:underline dark:text-brand-300">
                    {p.name}
                  </Link>
                </Row>
                <Row label="Patient ID">{p.patientCode}</Row>
                <Row label="Phone">{formatPhone(p.phone)}</Row>
                <Row label="Age / gender">{[p.age, GENDER[p.gender]].filter(Boolean).join(' · ') || null}</Row>
                <Row label="Category">{p.category?.name}</Row>
                <Row label="Treatment">{p.treatmentCategory}</Row>
                <Row label="Surgery">{p.surgery?.name}</Row>
              </dl>
            ) : (
              <p className="py-3 text-sm text-slate-500">
                <UserRound className="mr-1 inline size-4" aria-hidden="true" />
                {call.patientName} · {formatPhone(call.patientPhone)}
              </p>
            )}
          </Panel>

          <Panel title="Call information" bodyClassName="px-5 py-3">
            <dl className="divide-y divide-slate-100 dark:divide-white/10">
              <Row label="Call type">{CALL_PURPOSE[call.purpose]}</Row>
              <Row label="Direction">{call.direction === 'inbound' ? 'Incoming' : 'Outgoing'}</Row>
              <Row label="Sent to AI">{formatDateTime(call.createdAt)}</Row>
              <Row label="Started">{call.startedAt && formatDateTime(call.startedAt)}</Row>
              <Row label="Ended">{call.endedAt && formatDateTime(call.endedAt)}</Row>
              <Row label="Duration">{formatDuration(call.durationSec)}</Row>
              <Row label="Sent by">{call.initiatedBy?.name}</Row>
              <Row label="AI call ID">{call.pythonCallId}</Row>
              <Row label="Follow-up">{call.followUp && `${formatDay(call.followUp.dueDate)} · ${FOLLOW_UP_TYPE[call.followUp.type]}`}</Row>
              <Row label="Urgency">{call.urgency}</Row>
            </dl>
          </Panel>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <Panel title="AI summary" bodyClassName="p-5">
            {call.summary || call.outcome || call.followUpRecommendation ? (
              <div className="space-y-4 text-sm">
                {call.summary && <p className="leading-relaxed whitespace-pre-line text-slate-700 dark:text-slate-300">{call.summary}</p>}
                {call.outcome && (
                  <p>
                    <strong className="text-ink dark:text-white">Outcome:</strong> {call.outcome}
                  </p>
                )}
                {call.followUpRecommendation && (
                  <p className="rounded-2xl bg-brand-50 p-4 text-brand-900 dark:bg-brand-500/10 dark:text-brand-100">
                    <strong>Follow-up recommendation:</strong> {call.followUpRecommendation}
                  </p>
                )}
              </div>
            ) : (
              <EmptyState icon={Bot} title="No summary yet" text="The AI agent’s summary, outcome and recommendations appear here once the call has finished and the AI service has reported back." />
            )}
          </Panel>

          <Panel title="Recording" bodyClassName="p-5">
            {call.recording?.available ? (
              <RecordingPlayer callId={call._id} />
            ) : (
              <EmptyState icon={AudioLines} title="No recording available" text="The AI service has not provided a recording for this call. (The current Python service does not store recordings.)" />
            )}
          </Panel>

          <Panel title="Conversation transcript">
            {hasTranscript ? (
              <ol className="space-y-3 p-5">
                {call.transcript.map((t, i) => {
                  const agent = /assistant|agent|bot|ai/i.test(t.role);
                  return (
                    <li key={i} className={cn('flex', agent ? 'justify-start' : 'justify-end')}>
                      <div className={cn('max-w-[80%] rounded-2xl px-4 py-2.5 text-sm', agent ? 'rounded-bl-md bg-slate-100 text-ink dark:bg-white/10 dark:text-white' : 'rounded-br-md bg-brand-600 text-white')}>
                        <p className="mb-0.5 text-[11px] font-semibold opacity-70">{agent ? 'AI agent' : 'Patient'}</p>
                        <p className="whitespace-pre-line">{t.text}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <EmptyState icon={FileText} title="No transcript available" text="The transcript appears here when the AI service returns it for this call." />
            )}
          </Panel>

          <p className="flex items-center gap-2 text-xs text-slate-500">
            <Phone className="size-3.5" aria-hidden="true" /> Call records contain patient health information. Do not share outside the clinic.
          </p>
        </div>
      </div>
      {p && (
        <BulkCallDialog open={againOpen} onClose={() => setAgainOpen(false)} patientIds={[p._id]} patients={[p]} basePath={base} onDone={reload} />
      )}
    </div>
  );
}
