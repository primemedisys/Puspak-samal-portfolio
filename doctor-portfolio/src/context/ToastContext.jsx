import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CircleCheck, Info, TriangleAlert, X } from 'lucide-react';

const ToastContext = createContext(null);

const styles = {
  success: { icon: CircleCheck, className: 'text-accent-600 dark:text-accent-400' },
  error: { icon: TriangleAlert, className: 'text-red-600 dark:text-red-400' },
  info: { icon: Info, className: 'text-brand-600 dark:text-brand-400' },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const show = useCallback(
    (type, message, duration = 4500) => {
      const id = ++nextId.current;
      setToasts((list) => [...list.slice(-3), { id, type, message }]);
      setTimeout(() => dismiss(id), duration);
    },
    [dismiss]
  );

  const toast = useMemo(
    () => ({
      success: (m) => show('success', m),
      error: (m) => show('error', m, 6500),
      info: (m) => show('info', m),
    }),
    [show]
  );

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {createPortal(
        <div className="pointer-events-none fixed top-4 right-4 left-4 z-[90] flex flex-col items-end gap-2 sm:left-auto" aria-live="polite">
          <AnimatePresence initial={false}>
            {toasts.map((t) => {
              const { icon: Icon, className } = styles[t.type];
              return (
                <motion.div
                  key={t.id}
                  layout
                  initial={{ opacity: 0, x: 40, scale: 0.96 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 40, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  role={t.type === 'error' ? 'alert' : 'status'}
                  className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm shadow-lift dark:border-white/10 dark:bg-slate-900"
                >
                  <Icon className={`mt-0.5 size-5 shrink-0 ${className}`} aria-hidden="true" />
                  <p className="flex-1 text-slate-700 dark:text-slate-200">{t.message}</p>
                  <button type="button" onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white" aria-label="Dismiss">
                    <X className="size-4" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
