import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';

const SIZES = { sm: 'max-w-md', md: 'max-w-2xl', lg: 'max-w-4xl' };

/**
 * Modal dialog (`variant="center"`) or side drawer (`variant="drawer"`).
 * Closes on Escape and backdrop click unless `locked` (e.g. while saving).
 */
export default function Modal({ open, onClose, title, description, size = 'md', variant = 'center', locked, footer, children }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => e.key === 'Escape' && !locked && onClose();
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(() => panelRef.current?.querySelector('input, select, textarea, button')?.focus());
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      previous?.focus?.();
    };
  }, [open, locked, onClose]);

  const drawer = variant === 'drawer';

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          className={cn('fixed inset-0 z-[75] flex bg-ink/55 backdrop-blur-sm', drawer ? 'justify-end' : 'items-end justify-center p-0 sm:items-center sm:p-4')}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && !locked && onClose()}
        >
          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
            className={cn(
              'flex max-h-full w-full flex-col bg-white shadow-2xl dark:bg-slate-900',
              drawer ? 'h-full max-w-xl' : cn(SIZES[size], 'max-h-[92dvh] rounded-t-3xl sm:rounded-3xl')
            )}
            initial={drawer ? { x: '100%' } : { y: 40, opacity: 0, scale: 0.98 }}
            animate={drawer ? { x: 0 } : { y: 0, opacity: 1, scale: 1 }}
            exit={drawer ? { x: '100%' } : { y: 30, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-white/10">
              <div className="min-w-0">
                <h2 id="modal-title" className="text-lg font-bold">
                  {title}
                </h2>
                {description && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={locked}
                className="grid size-9 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100 disabled:opacity-40 dark:hover:bg-white/5"
                aria-label="Close"
              >
                <X className="size-5" />
              </button>
            </header>
            <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
            {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-slate-100 px-6 py-4 dark:border-white/10">{footer}</footer>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
