// Small building blocks shared by the dashboard pages.
import { ChevronLeft, ChevronRight, Inbox, RefreshCw, TriangleAlert } from 'lucide-react';
import Button from '../../components/ui/Button';
import { cn } from '../../utils/cn';

export function PageTitle({ title, description, actions, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{description}</p>}
        {children}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, className, bodyClassName, children }) {
  return (
    <section className={cn('card overflow-hidden', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-white/10">
          {title && <h2 className="min-w-[12rem] flex-1 font-bold">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-slate-100 dark:bg-white/5">
        <Icon className="size-7 text-slate-400" aria-hidden="true" />
      </span>
      <p className="mt-2 font-semibold text-ink dark:text-white">{title}</p>
      {text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center" role="alert">
      <TriangleAlert className="size-8 text-red-500" aria-hidden="true" />
      <p className="max-w-md text-sm text-slate-600 dark:text-slate-400">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function Skeleton({ className }) {
  return <span className={cn('block animate-pulse rounded-lg bg-slate-200 dark:bg-white/10', className)} />;
}

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;
  const { page, pages, total, limit } = pagination;
  const from = (page - 1) * limit + 1;
  const to = Math.min(total, page * limit);
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-sm dark:border-white/10" aria-label="Pagination">
      <p className="text-slate-500">
        {from}–{to} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" iconLeft={ChevronLeft} disabled={page <= 1} onClick={() => onPage(page - 1)}>
          Previous
        </Button>
        <span className="hidden text-slate-500 sm:inline">
          Page {page} of {pages}
        </span>
        <Button variant="secondary" size="sm" icon={ChevronRight} disabled={page >= pages} onClick={() => onPage(page + 1)}>
          Next
        </Button>
      </div>
    </nav>
  );
}

const controlBase =
  'w-full rounded-xl border border-slate-200 bg-white text-sm text-ink focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15 focus:outline-none disabled:opacity-60 dark:border-white/10 dark:bg-slate-900 dark:text-white';

/** Compact select used in filter bars. */
export function FilterSelect({ label, value, onChange, options, className }) {
  return (
    <label className={cn('block', className)}>
      <span className="sr-only">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className={cn(controlBase, 'h-10 pr-8 pl-3')} aria-label={label}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Labelled form control wrapper for dashboard forms. */
export function Field({ label, error, hint, optional, children, className, htmlFor }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-slate-700 dark:text-slate-200">
        {label} {optional && <span className="font-normal text-slate-400">(optional)</span>}
      </label>
      <div className="mt-1.5">{children}</div>
      {error ? (
        <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">{error}</p>
      ) : (
        hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>
      )}
    </div>
  );
}

export const inputClass = (error) => cn(controlBase, 'h-11 px-3.5', error && 'border-red-400');
export const textareaClass = (error) => cn(controlBase, 'px-3.5 py-2.5', error && 'border-red-400');
