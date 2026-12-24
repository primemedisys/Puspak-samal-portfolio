import { useEffect, useState } from 'react';
import { Bot, Plug, Unplug } from 'lucide-react';
import { getAgentStatus } from '../../services/callService';
import { cn } from '../../utils/cn';
import { useAuth } from '../../context/AuthContext';

/**
 * Shows whether the Python AI calling service is configured and reachable.
 * This is a live check through Express – it never assumes the service works.
 */
export default function AgentStatusBanner({ compact, onStatus }) {
  const [status, setStatus] = useState(null);
  const { isAdmin } = useAuth();

  useEffect(() => {
    let alive = true;
    getAgentStatus()
      .then((s) => {
        if (!alive) return;
        setStatus(s);
        onStatus?.(s);
      })
      .catch(() => alive && setStatus({ configured: false, reachable: false, message: 'Could not check the AI service.' }));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!status) {
    return <div className={cn('h-14 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5', compact && 'h-10')} />;
  }

  const ok = status.configured && status.reachable;
  const Icon = ok ? Plug : status.configured ? Unplug : Bot;
  const title = ok ? 'AI calling service connected' : status.configured ? 'AI calling service not reachable' : 'AI calling service not connected yet';
  const text = ok
    ? 'Selected patients can be forwarded to the AI voice agent.'
    : status.configured
      ? status.message || 'Check that the Python service is running.'
      : isAdmin
        ? 'Set PYTHON_AGENT_URL on the backend. Patients can still be managed; forwarding calls will report that the service is unavailable.'
        : 'Patients and follow-ups can still be managed. Please tell the doctor – calls cannot be placed until the AI service is connected.';

  return (
    <div
      role="status"
      className={cn(
        'flex items-start gap-3 rounded-2xl border p-4 text-sm',
        ok
          ? 'border-accent-200 bg-accent-50 text-accent-900 dark:border-accent-500/30 dark:bg-accent-500/10 dark:text-accent-100'
          : 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-100',
        compact && 'p-3'
      )}
    >
      <Icon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">{title}.</strong> {!compact && text}
      </p>
    </div>
  );
}
