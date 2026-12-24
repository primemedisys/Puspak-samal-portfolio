import { useState } from 'react';
import { CircleCheck, CircleX, KeyRound, LoaderCircle, RefreshCw, ShieldCheck, Webhook } from 'lucide-react';
import { ErrorState, Panel, Skeleton } from './ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import { getIntegrationStatus, runCallSyncNow } from '../../services/aiService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { cn, formatDateTime } from '../../utils/cn';

const REASONS = {
  not_configured: 'PYTHON_AGENT_URL is not set on the backend.',
  unreachable: 'The AI service could not be reached.',
  no_openapi: 'The AI service did not publish its API description (/openapi.json).',
};

function Flag({ ok, children }) {
  return (
    <li className="flex items-start gap-2.5 py-2 text-sm">
      {ok ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-accent-600" aria-label="Available" /> : <CircleX className="mt-0.5 size-4 shrink-0 text-slate-400" aria-label="Not available" />}
      <span className={cn(!ok && 'text-slate-500')}>{children}</span>
    </li>
  );
}

/** Admin view of the Python AI service: connection, detected capabilities, webhook and sync. */
export default function IntegrationPanel() {
  const toast = useToast();
  const [refresh, setRefresh] = useState(0);
  const { data, loading, error, reload } = useApi(() => getIntegrationStatus(refresh > 0), [refresh]);
  const [syncing, setSyncing] = useState(false);

  const runSync = async () => {
    setSyncing(true);
    try {
      const res = await runCallSyncNow();
      const r = res.data.result;
      toast.success(`${res.message} Checked ${r.checked}, updated ${r.updated}${r.released ? `, released ${r.released} stale` : ''}.${r.skipped ? ` (${r.skipped})` : ''}`);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSyncing(false);
    }
  };

  return (
    <Panel
      title="AI integration"
      actions={
        <Button variant="ghost" size="sm" iconLeft={RefreshCw} onClick={() => setRefresh((n) => n + 1)} disabled={loading} className={cn(loading && '[&_svg]:animate-spin')}>
          Re-check
        </Button>
      }
      bodyClassName="p-5"
    >
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-6 w-full" />
          ))}
        </div>
      ) : (
        <div className="space-y-5 text-sm">
          <ul className="divide-y divide-slate-100 dark:divide-white/10">
            <Flag ok={data.configured}>Service URL {data.configured ? 'configured' : 'not set (PYTHON_AGENT_URL)'}</Flag>
            <Flag ok={data.reachable}>{data.reachable ? `Reachable (health ${data.healthStatus})` : data.message || 'Not reachable'}</Flag>
            <Flag ok={data.apiKeyConfigured}>
              <KeyRound className="mr-1 inline size-3.5" aria-hidden="true" />
              API key {data.apiKeyConfigured ? 'configured' : 'not set (PYTHON_AGENT_API_KEY)'}
            </Flag>
          </ul>

          <div>
            <p className="font-semibold text-ink dark:text-white">Features the AI service provides</p>
            {!data.capabilitiesKnown && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Could not detect: {REASONS[data.capabilitiesReason] || 'unknown reason'}</p>}
            <ul className="mt-1 divide-y divide-slate-100 dark:divide-white/10">
              {data.capabilities.map((c) => (
                <Flag key={c.key} ok={c.available}>
                  {c.label}
                  <span className="block font-mono text-[11px] text-slate-400">{c.endpoint}</span>
                </Flag>
              ))}
            </ul>
            <p className="mt-2 text-xs text-slate-500">Missing features switch on automatically once the Python service adds the endpoint (see backend/PYTHON_INTEGRATION.md).</p>
          </div>

          <div className="rounded-2xl bg-slate-50 p-4 dark:bg-white/5">
            <p className="flex items-center gap-2 font-semibold text-ink dark:text-white">
              <Webhook className="size-4" aria-hidden="true" /> Call-status webhook
            </p>
            <p className="mt-1 text-slate-600 dark:text-slate-400">
              {data.webhook.secretConfigured ? (
                <>
                  <ShieldCheck className="mr-1 inline size-4 text-accent-600" aria-hidden="true" />
                  Signing secret configured. The Python service should POST signed events to:
                </>
              ) : (
                'Not active – set PYTHON_WEBHOOK_SECRET on the backend and share it with the Python team. Endpoint:'
              )}
            </p>
            <code className="mt-2 block rounded-lg bg-white px-3 py-2 font-mono text-xs break-all text-slate-700 ring-1 ring-slate-200 dark:bg-slate-950 dark:text-slate-300 dark:ring-white/10">
              {(import.meta.env.VITE_API_URL || '').replace(/\/api\/v1\/?$/, '')}
              {data.webhook.path}
            </code>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Status polling {data.sync.intervalSec > 0 ? `every ${data.sync.intervalSec}s` : 'off'} · stale after {data.sync.staleHours}h
              <br />
              Last run: {data.sync.lastRunAt ? formatDateTime(data.sync.lastRunAt) : 'not yet'}
              {data.sync.lastResult?.skipped && ` · ${data.sync.lastResult.skipped}`}
              {data.sync.lastError && <span className="text-red-600"> · {data.sync.lastError}</span>}
            </p>
            <Button size="sm" variant="secondary" iconLeft={syncing ? LoaderCircle : RefreshCw} disabled={syncing} onClick={runSync} className={cn(syncing && '[&_svg]:animate-spin')}>
              Sync call status now
            </Button>
          </div>
        </div>
      )}
    </Panel>
  );
}
