import { useRef } from 'react';
import { ArrowUpRight, Award, GraduationCap } from 'lucide-react';
import { gsap, useGSAP } from '../../utils/gsap';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { toneAt } from '../../config/tones';
import { cn } from '../../utils/cn';

/**
 * Single-column vertical timeline (education and training). The line draws itself as the visitor scrolls
 * and each entry slides in; selecting an entry opens its details. `items` are already in display order.
 */
export default function Timeline({ items, highlight, onOpen }) {
  const root = useRef(null);
  const reduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reduced) return;
      gsap.fromTo('[data-line]', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: root.current, start: 'top 80%', end: 'bottom 65%', scrub: true } });
      gsap.utils.toArray('[data-entry]', root.current).forEach((el) => {
        gsap.from(el, { x: 24, autoAlpha: 0, duration: 0.6, ease: 'power3.out', clearProps: 'transform,opacity,visibility', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
    },
    { scope: root, dependencies: [reduced, items.length] }
  );

  return (
    <div ref={root} className="relative">
      <span className="absolute top-2 bottom-2 left-[7px] w-0.5 rounded-full bg-slate-200 dark:bg-white/10" aria-hidden="true" />
      <span data-line className="absolute top-2 bottom-2 left-[7px] w-0.5 origin-top rounded-full bg-brand-500" aria-hidden="true" />
      <ol className="space-y-3">
        {items.map((q, i) => {
          const top = q.title === highlight;
          const Icon = q.type === 'training' ? Award : GraduationCap;
          return (
            <li key={`${q.year}-${q.title}`} data-entry className={cn('relative pl-9', toneAt(i))}>
              <span className="absolute top-5 left-0 grid size-4 place-items-center rounded-full border-2 border-current bg-white tone-text dark:bg-coal" aria-hidden="true">
                <span className="size-1.5 rounded-full bg-current" />
              </span>
              <button type="button" onClick={() => onOpen(q)} className="group card card-hover flex w-full items-start gap-3 p-4 text-left">
                <span className="tone-chip grid size-9 shrink-0 place-items-center rounded-lg transition-transform group-hover:-rotate-6">
                  <Icon className="size-[18px]" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    {q.year && <span className="tone-text text-sm font-bold">{q.year}</span>}
                    {top && <span className="tone-chip rounded-full px-2 py-0.5 text-[11px] font-semibold">Highest qualification</span>}
                  </span>
                  <span className="mt-0.5 block text-[15px] font-semibold text-ink dark:text-white">{q.title}</span>
                  <span className="block text-[13px] text-slate-500 dark:text-slate-400">
                    {q.institution}
                    {q.location ? `, ${q.location}` : ''}
                  </span>
                  {q.details && <span className="mt-1 line-clamp-2 text-[13px] text-slate-500 dark:text-slate-400">{q.details}</span>}
                </span>
                <ArrowUpRight className="size-4 shrink-0 text-slate-300 transition group-hover:text-brand-600 dark:text-slate-600" aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
