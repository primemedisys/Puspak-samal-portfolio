import { Ban, CircleCheck, CircleX, Clock3, Hourglass, LoaderCircle, Minus, PhoneMissed, Sparkles, UserCheck } from 'lucide-react';
import { CALL_STATUS, FOLLOW_UP_STATUS, LAST_CALL_STATUS } from '../constants';
import { cn } from '../../utils/cn';

// Status colours are reserved for state and always shown with an icon and a label.
const TONES = {
  info: 'bg-brand-50 text-brand-700 ring-brand-200 dark:bg-brand-500/10 dark:text-brand-200 dark:ring-brand-500/30',
  good: 'bg-accent-50 text-accent-800 ring-accent-200 dark:bg-accent-500/10 dark:text-accent-200 dark:ring-accent-500/30',
  warn: 'bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/10 dark:text-amber-200 dark:ring-amber-500/30',
  bad: 'bg-red-50 text-red-700 ring-red-200 dark:bg-red-500/10 dark:text-red-200 dark:ring-red-500/30',
  muted: 'bg-slate-100 text-slate-600 ring-slate-200 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10',
};

const KINDS = {
  call: {
    labels: CALL_STATUS,
    map: {
      queued: ['info', Clock3],
      processing: ['info', LoaderCircle],
      completed: ['good', CircleCheck],
      failed: ['bad', CircleX],
      no_answer: ['warn', PhoneMissed],
      cancelled: ['muted', Ban],
    },
  },
  lastCall: { labels: LAST_CALL_STATUS, map: { never: ['muted', Minus] } },
  followUp: {
    labels: FOLLOW_UP_STATUS,
    map: { pending: ['info', Clock3], done: ['good', CircleCheck], missed: ['bad', CircleX], cancelled: ['muted', Ban] },
  },
  account: {
    labels: { pending: 'Pending', active: 'Approved', rejected: 'Rejected', disabled: 'Disabled' },
    map: { pending: ['warn', Hourglass], active: ['good', UserCheck], rejected: ['bad', CircleX], disabled: ['muted', Ban] },
  },
  knowledge: {
    labels: { draft: 'Draft – not sent', submitted: 'Sent – awaiting AI', synced: 'Synced with AI', failed: 'Sync failed' },
    map: { draft: ['muted', Minus], submitted: ['info', Clock3], synced: ['good', CircleCheck], failed: ['bad', CircleX] },
  },
  content: {
    labels: { published: 'Published', draft: 'Draft' },
    map: { published: ['good', CircleCheck], draft: ['muted', Minus] },
  },
  enquiry: {
    labels: { new: 'New', contacted: 'Contacted', closed: 'Closed' },
    map: { new: ['info', Sparkles], contacted: ['good', CircleCheck], closed: ['muted', Minus] },
  },
};
KINDS.lastCall.map = { ...KINDS.call.map, ...KINDS.lastCall.map };

export default function StatusBadge({ status, kind = 'account', className }) {
  const def = KINDS[kind] || KINDS.account;
  const [tone, Icon] = def.map[status] || ['muted', Minus];
  return (
    <span className={cn('inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ring-1 ring-inset', TONES[tone], className)}>
      <Icon className={cn('size-3.5', status === 'processing' && 'animate-spin motion-reduce:animate-none')} aria-hidden="true" />
      {def.labels[status] || status}
    </span>
  );
}
