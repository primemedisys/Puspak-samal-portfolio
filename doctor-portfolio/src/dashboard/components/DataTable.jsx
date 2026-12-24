import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { EmptyState, ErrorState, Skeleton } from './ui';
import { cn } from '../../utils/cn';

/**
 * Table for dashboard lists.
 *   columns: [{ key, header, render(row), sortKey?, className?, hideBelow?: 'md' | 'lg' | 'xl' }]
 *   selection (optional): { isSelected(row), onToggle(row), allOnPage, someOnPage, onTogglePage(), canSelect?(row) }
 *   sort (optional): { value: 'name' | '-name', onChange(value) }
 */
const HIDE = { md: 'hidden md:table-cell', lg: 'hidden lg:table-cell', xl: 'hidden xl:table-cell' };

export default function DataTable({ columns, rows, rowKey = (r) => r._id, loading, error, onRetry, empty, selection, sort, onRowClick, caption }) {
  const colSpan = columns.length + (selection ? 1 : 0);

  const sortIcon = (key) => {
    if (sort?.value === key) return ArrowUp;
    if (sort?.value === `-${key}`) return ArrowDown;
    return ArrowUpDown;
  };

  return (
    // `relative` makes this the containing block for absolutely positioned (sr-only) content,
    // so it is clipped by the scroll container instead of widening the whole page on phones.
    <div className="relative overflow-x-auto">
      <table className="w-full text-left text-sm md:min-w-[640px]">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="border-b border-slate-100 bg-slate-50/80 text-xs font-semibold tracking-wide text-slate-500 uppercase dark:border-white/10 dark:bg-white/[0.02]">
          <tr>
            {selection && (
              <th scope="col" className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  className="size-4 rounded accent-brand-600"
                  checked={selection.allOnPage}
                  ref={(el) => el && (el.indeterminate = !selection.allOnPage && selection.someOnPage)}
                  onChange={selection.onTogglePage}
                  aria-label="Select all patients on this page"
                  disabled={!rows?.length}
                />
              </th>
            )}
            {columns.map((c) => {
              const SortIcon = c.sortKey && sortIcon(c.sortKey);
              const active = sort && c.sortKey && (sort.value === c.sortKey || sort.value === `-${c.sortKey}`);
              return (
                <th
                  key={c.key}
                  scope="col"
                  className={cn('px-4 py-3 whitespace-nowrap', HIDE[c.hideBelow], c.className)}
                  aria-sort={active ? (sort.value.startsWith('-') ? 'descending' : 'ascending') : undefined}
                >
                  {c.sortKey && sort ? (
                    <button
                      type="button"
                      onClick={() => sort.onChange(sort.value === c.sortKey ? `-${c.sortKey}` : c.sortKey)}
                      className={cn('inline-flex items-center gap-1 uppercase hover:text-ink dark:hover:text-white', active && 'text-brand-700 dark:text-brand-300')}
                    >
                      {c.header}
                      <SortIcon className="size-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody className={cn('divide-y divide-slate-100 dark:divide-white/10', loading && rows?.length && 'opacity-60 transition-opacity')}>
          {error ? (
            <tr>
              <td colSpan={colSpan}>
                <ErrorState message={error} onRetry={onRetry} />
              </td>
            </tr>
          ) : loading && !rows?.length ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>
                {Array.from({ length: colSpan }).map((__, j) => (
                  <td key={j} className="px-4 py-4">
                    <Skeleton className={j === 0 && selection ? 'size-4' : 'h-4 w-full max-w-[10rem]'} />
                  </td>
                ))}
              </tr>
            ))
          ) : !rows?.length ? (
            <tr>
              <td colSpan={colSpan}>{empty}</td>
            </tr>
          ) : (
            rows.map((row) => {
              const selected = selection?.isSelected(row);
              return (
                <tr
                  key={rowKey(row)}
                  className={cn(
                    'transition-colors',
                    onRowClick && 'cursor-pointer hover:bg-slate-50 dark:hover:bg-white/[0.03]',
                    selected && 'bg-brand-50/60 dark:bg-brand-500/10'
                  )}
                  onClick={onRowClick ? (e) => !e.target.closest('a, button, input, label') && onRowClick(row) : undefined}
                >
                  {selection && (
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        className="size-4 rounded accent-brand-600"
                        checked={selected}
                        disabled={selection.canSelect ? !selection.canSelect(row) : false}
                        onChange={() => selection.onToggle(row)}
                        aria-label={`Select ${row.name || row.patientName || 'row'}`}
                      />
                    </td>
                  )}
                  {columns.map((c) => (
                    <td key={c.key} className={cn('px-4 py-3 align-middle', HIDE[c.hideBelow], c.className)}>
                      {c.render(row)}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
        </tbody>
      </table>
    </div>
  );
}
