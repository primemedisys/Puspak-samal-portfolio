import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { LoaderCircle, TriangleAlert } from 'lucide-react';
import Button from '../../components/ui/Button';
import { cn } from '../../utils/cn';

/**
 * Confirmation modal. Pass `withReason` to collect an optional note (e.g. why access was removed).
 * `onConfirm(reason)` may return a promise; the dialog shows a spinner until it settles.
 */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', tone = 'danger', withReason, onConfirm, onClose }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const cancelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setReason('');
    setBusy(false);
    cancelRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && !busy && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm(reason.trim());
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] grid place-items-center bg-ink/60 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => !busy && onClose()}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby="confirm-message"
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl dark:bg-slate-900"
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <span
              className={cn(
                'grid size-12 place-items-center rounded-2xl',
                tone === 'danger' ? 'bg-red-50 text-red-600 dark:bg-red-500/10' : 'bg-brand-50 text-brand-700 dark:bg-brand-500/10 dark:text-brand-300'
              )}
            >
              <TriangleAlert className="size-6" aria-hidden="true" />
            </span>
            <h2 id="confirm-title" className="mt-4 text-lg font-bold">
              {title}
            </h2>
            <p id="confirm-message" className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {message}
            </p>
            {withReason && (
              <div className="mt-4">
                <label htmlFor="confirm-reason" className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Note <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <textarea
                  id="confirm-reason"
                  rows={3}
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none dark:border-white/10 dark:bg-slate-950"
                />
              </div>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <Button ref={cancelRef} variant="secondary" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button
                onClick={confirm}
                disabled={busy}
                iconLeft={busy ? LoaderCircle : undefined}
                className={cn(busy && '[&_svg]:animate-spin', tone === 'danger' && 'from-red-600 to-rose-600 shadow-red-600/25 hover:from-red-700 hover:to-rose-700')}
              >
                {confirmLabel}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
