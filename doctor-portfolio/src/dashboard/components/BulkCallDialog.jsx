import { useEffect, useMemo, useState } from 'react';
import { Ban, CircleCheck, LoaderCircle, PhoneForwarded, TriangleAlert } from 'lucide-react';
import Modal from '../../components/common/Modal';
import AgentStatusBanner from './AgentStatusBanner';
import StatusBadge from './StatusBadge';
import { Field, inputClass } from './ui';
import Button from '../../components/ui/Button';
import { createBulkCalls } from '../../services/callService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { CALL_PURPOSE } from '../constants';
import { cn, formatPhone } from '../../utils/cn';

/**
 * Review → confirm → result for forwarding patients to the AI agent.
 *   patients: patient objects the page has loaded for the selection (shown in the review list)
 *   patientIds: every selected id (may include ids selected via "select all filtered" without loaded details)
 */
export default function BulkCallDialog({ open, onClose, patientIds, patients, basePath, onDone }) {
  const toast = useToast();
  const [purpose, setPurpose] = useState('follow_up');
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); // { ok, message, data }
  const [sentCount, setSentCount] = useState(0); // selection is cleared by the page after success
  // One key per dialog opening: a double click or retry can never queue the same calls twice.
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    if (open) {
      setPurpose('follow_up');
      setConfirmed(false);
      setResult(null);
      setRequestKey(crypto.randomUUID());
    }
  }, [open]);

  const known = useMemo(() => new Map(patients.map((p) => [p._id, p])), [patients]);
  const flagged = patients.filter((p) => patientIds.includes(p._id) && p.doNotCall);
  const offPage = patientIds.filter((id) => !known.has(id)).length;

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setSentCount(patientIds.length);
    try {
      const res = await createBulkCalls({ patientIds, purpose, requestKey });
      setResult({ ok: true, message: res.message, data: res.data });
      toast.success(res.message);
      onDone?.(res.data);
    } catch (err) {
      const body = err?.response?.data;
      setResult({ ok: false, message: getErrorMessage(err, 'The calls could not be forwarded.'), code: body?.code, details: Array.isArray(body?.details) ? body.details : [] });
      // Failed calls may have been recorded – let the page refresh call statuses.
      onDone?.(null);
    } finally {
      setBusy(false);
    }
  };

  const rejected = result?.ok ? result.data.rejected || [] : result?.details || [];

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={busy}
      size="md"
      title="Forward to AI agent"
      description={
        result
          ? `${sentCount} patient${sentCount === 1 ? '' : 's'} submitted`
          : `${patientIds.length} patient${patientIds.length === 1 ? '' : 's'} selected`
      }
      footer={
        result ? (
          <>
            <Button variant="secondary" to={`${basePath}/calls`} onClick={onClose}>
              View call queue
            </Button>
            <Button onClick={onClose}>Done</Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose} disabled={busy}>
              Cancel
            </Button>
            <Button onClick={submit} disabled={!confirmed || busy} iconLeft={busy ? LoaderCircle : PhoneForwarded} className={cn(busy && '[&_svg]:animate-spin')}>
              {busy ? 'Sending…' : `Send ${patientIds.length} to AI agent`}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <div className="space-y-4">
          <div
            role={result.ok ? 'status' : 'alert'}
            className={cn(
              'flex gap-3 rounded-2xl border p-4 text-sm',
              result.ok
                ? 'border-accent-200 bg-accent-50 text-accent-900 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-100'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
            )}
          >
            {result.ok ? <CircleCheck className="size-5 shrink-0" aria-hidden="true" /> : <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />}
            <p>{result.message}</p>
          </div>
          {result.ok && result.data.failed > 0 && (
            <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-500/10 dark:text-amber-100">
              {result.data.failed} call{result.data.failed === 1 ? ' was' : 's were'} not accepted by the AI service. The reason is shown in Call History.
            </p>
          )}
          {rejected.length > 0 && (
            <div>
              <p className="text-sm font-semibold">Not sent ({rejected.length})</p>
              <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-sm">
                {rejected.map((r) => (
                  <li key={r.patientId} className="flex justify-between gap-3 rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/5">
                    <span className="font-medium">{r.name || known.get(r.patientId)?.name || 'Patient'}</span>
                    <span className="text-slate-500">{r.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <AgentStatusBanner compact />

          <Field label="Purpose of the call" htmlFor="bc-purpose" hint="Sent to the AI agent with each call.">
            <select id="bc-purpose" className={inputClass()} value={purpose} onChange={(e) => setPurpose(e.target.value)}>
              {Object.entries(CALL_PURPOSE).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </Field>

          <div>
            <p className="text-sm font-semibold">Review patients</p>
            <ul className="mt-2 max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 dark:divide-white/10 dark:border-white/10">
              {patientIds
                .filter((id) => known.has(id))
                .map((id) => {
                  const p = known.get(id);
                  return (
                    <li key={id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-ink dark:text-white">{p.name}</span>
                        <span className="text-xs text-slate-500">
                          {p.patientCode} · {formatPhone(p.phone)}
                        </span>
                      </span>
                      {p.doNotCall ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-600">
                          <Ban className="size-3.5" aria-hidden="true" /> Do not call
                        </span>
                      ) : (
                        <StatusBadge kind="lastCall" status={p.lastCallStatus} />
                      )}
                    </li>
                  );
                })}
              {offPage > 0 && <li className="px-4 py-2.5 text-sm text-slate-500">+ {offPage} more selected from other pages or filters</li>}
            </ul>
            {flagged.length > 0 && (
              <p className="mt-2 text-xs text-amber-700 dark:text-amber-300">
                {flagged.length} patient{flagged.length === 1 ? ' is' : 's are'} marked “do not call” and will be skipped.
              </p>
            )}
          </div>

          <p className="text-xs text-slate-500">
            The server checks every patient again before sending: archived patients, “do not call” patients and anyone already in the call queue are skipped.
          </p>

          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-brand-600" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
            I confirm these patients should receive an automated call from the AI agent.
          </label>
        </div>
      )}
    </Modal>
  );
}
