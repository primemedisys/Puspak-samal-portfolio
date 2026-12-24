import { useState } from 'react';
import { cn } from '../../utils/cn';

/**
 * Single-series vertical bar chart (one hue – magnitude only, so no legend is needed;
 * the panel title names the series). Hover / focus a bar for its exact value.
 * A visually hidden table carries the same numbers for screen readers.
 *   data: [{ label, value, detail? }]
 */
export default function BarChart({ data, valueLabel, height = 180, emptyText = 'No data yet.' }) {
  const [active, setActive] = useState(null);
  const max = Math.max(...data.map((d) => d.value), 0);
  const allZero = max === 0;
  // A few round gridlines; recessive styling.
  const step = max <= 4 ? 1 : Math.ceil(max / 4);
  const top = allZero ? 4 : Math.ceil(max / step) * step;
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);

  return (
    <figure className="relative">
      <div className="flex gap-3" style={{ height }}>
        {/* y-axis labels */}
        <div className="relative w-6 shrink-0 text-right text-[11px] text-slate-400" aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          {ticks.map((t) => (
            <span
              key={t}
              aria-hidden="true"
              className={cn('absolute inset-x-0 border-t', t === 0 ? 'border-slate-300 dark:border-white/20' : 'border-dashed border-slate-100 dark:border-white/5')}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px] px-1">
            {data.map((d, i) => (
              <button
                key={d.label}
                type="button"
                className="group relative flex h-full flex-1 items-end justify-center focus-visible:outline-none"
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                aria-label={`${d.label}: ${d.value} ${valueLabel}`}
              >
                <span
                  className={cn(
                    'w-full max-w-10 rounded-t-[4px] bg-brand-600 transition-colors dark:bg-brand-400',
                    active === i && 'bg-brand-800 dark:bg-brand-300',
                    'group-focus-visible:ring-2 group-focus-visible:ring-brand-500 group-focus-visible:ring-offset-2'
                  )}
                  style={{ height: d.value ? `max(${(d.value / top) * 100}%, 3px)` : 0 }}
                />
                {active === i && (
                  <span className="pointer-events-none absolute bottom-full z-10 mb-2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg dark:bg-white dark:text-ink">
                    <span className="block font-semibold">{d.label}</span>
                    {d.value} {valueLabel}
                    {d.detail && <span className="block text-white/70 dark:text-ink/70">{d.detail}</span>}
                  </span>
                )}
              </button>
            ))}
          </div>
          {allZero && <p className="absolute inset-0 grid place-items-center text-sm text-slate-400">{emptyText}</p>}
        </div>
      </div>
      <div className="mt-2 flex gap-[2px] pl-9 pr-1 text-[11px] text-slate-500" aria-hidden="true">
        {data.map((d) => (
          <span key={d.label} className="flex-1 truncate text-center">
            {d.short || d.label}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <thead>
          <tr>
            <th>Day</th>
            <th>{valueLabel}</th>
          </tr>
        </thead>
        <tbody>
          {data.map((d) => (
            <tr key={d.label}>
              <td>{d.label}</td>
              <td>{d.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
