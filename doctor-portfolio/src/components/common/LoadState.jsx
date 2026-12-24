import { RefreshCw, TriangleAlert } from 'lucide-react';
import Button from '../ui/Button';

/** Loading / error block for pages that fetch their own content. */
export function PageLoading() {
  return (
    <div className="container-x section-y" role="status" aria-label="Loading">
      <span className="block h-8 w-2/3 animate-pulse rounded-lg bg-slate-100 dark:bg-white/5" />
      <span className="mt-4 block h-4 w-full animate-pulse rounded bg-slate-100 dark:bg-white/5" />
      <span className="mt-2 block h-4 w-5/6 animate-pulse rounded bg-slate-100 dark:bg-white/5" />
      <span className="mt-8 block h-56 w-full animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />
    </div>
  );
}

export function PageError({ message, onRetry }) {
  return (
    <div className="container-x section-y flex flex-col items-center gap-3 text-center" role="alert">
      <TriangleAlert className="size-8 text-amber-500" aria-hidden="true" />
      <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" iconLeft={RefreshCw} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
