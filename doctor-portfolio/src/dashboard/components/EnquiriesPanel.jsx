import { useState } from 'react';
import { Check, Inbox, MessageCircle, Phone, RotateCcw, X } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { EmptyState, ErrorState, Panel, Skeleton } from './ui';
import Button from '../../components/ui/Button';
import useApi from '../../hooks/useApi';
import { listEnquiries, updateEnquiryStatus } from '../../services/enquiryService';
import { getErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import { cn, formatDateTime, formatPhone } from '../../utils/cn';

const TYPE = { appointment: 'Appointment', 'opd-timings': 'OPD timings', general: 'General', other: 'Other' };
const CONTACT = { phone: 'phone call', whatsapp: 'WhatsApp', email: 'email' };
const FILTERS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: '', label: 'All' },
];

/** Website appointment enquiries with quick handling actions (both roles). */
export default function EnquiriesPanel({ limit = 6, onChanged }) {
  const toast = useToast();
  const [status, setStatus] = useState('new');
  const { data, loading, error, reload } = useApi(() => listEnquiries({ status: status || undefined, limit }), [status, limit]);
  const [busyId, setBusyId] = useState(null);

  const setEnquiryStatus = async (e, next) => {
    setBusyId(e._id);
    try {
      const res = await updateEnquiryStatus(e._id, next);
      toast.success(res.message);
      reload();
      onChanged?.();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Panel
      title="Website enquiries"
      actions={
        <span className="flex gap-1" role="group" aria-label="Filter enquiries">
          {FILTERS.map((f) => (
            <button
              key={f.label}
              type="button"
              aria-pressed={status === f.value}
              onClick={() => setStatus(f.value)}
              className={cn(
                'rounded-lg px-2.5 py-1 text-xs font-semibold',
                status === f.value ? 'bg-brand-600 text-white' : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/5'
              )}
            >
              {f.label}
            </button>
          ))}
        </span>
      }
    >
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : loading && !data ? (
        <div className="space-y-2 p-5">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : data.items.length === 0 ? (
        <EmptyState icon={Inbox} title={status === 'new' ? 'No new enquiries' : 'No enquiries'} text="Contact-form messages and appointment requests from the website appear here." />
      ) : (
        <ul className="divide-y divide-slate-100 dark:divide-white/10">
          {data.items.map((e) => (
            <li key={e._id} className="px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold text-ink dark:text-white">{e.name}</p>
                <StatusBadge kind="enquiry" status={e.status} />
                <span className="ml-auto text-xs text-slate-500">{formatDateTime(e.createdAt)}</span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500">
                {TYPE[e.enquiryType]} · prefers {CONTACT[e.preferredContact]}
                {e.email && ` · ${e.email}`}
                {e.handledBy && ` · handled by ${e.handledBy.name}`}
              </p>
              {(e.clinicName || e.preferredDate || e.preferredTime) && (
                <p className="mt-1 text-xs font-medium text-brand-700 dark:text-brand-300">
                  {[e.clinicName, e.preferredDate && new Date(e.preferredDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }), e.preferredTime].filter(Boolean).join(' · ')}
                </p>
              )}
              {e.subject && <p className="mt-1 text-sm font-semibold text-ink dark:text-white">{e.subject}</p>}
              <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300">{e.message}</p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" iconLeft={Phone} href={`tel:${e.phone}`}>
                  {formatPhone(e.phone)}
                </Button>
                {e.preferredContact === 'whatsapp' && (
                  <Button size="sm" variant="secondary" iconLeft={MessageCircle} href={`https://wa.me/${e.phone.replace('+', '')}`}>
                    WhatsApp
                  </Button>
                )}
                {e.status === 'new' && (
                  <Button size="sm" variant="accent" iconLeft={Check} disabled={busyId === e._id} onClick={() => setEnquiryStatus(e, 'contacted')}>
                    Mark contacted
                  </Button>
                )}
                {e.status !== 'closed' && (
                  <Button size="sm" variant="ghost" iconLeft={X} disabled={busyId === e._id} onClick={() => setEnquiryStatus(e, 'closed')}>
                    Close
                  </Button>
                )}
                {e.status === 'closed' && (
                  <Button size="sm" variant="ghost" iconLeft={RotateCcw} disabled={busyId === e._id} onClick={() => setEnquiryStatus(e, 'new')}>
                    Reopen
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
