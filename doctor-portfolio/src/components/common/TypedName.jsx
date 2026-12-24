import { useEffect, useState } from 'react';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/**
 * "Dr. Pushpak" stays fixed; only the last part ("Samal") is typed, held, erased and typed again.
 * Screen readers get the full name straight away, and reduced-motion visitors see it without animation.
 */
export default function TypedName({ lead, typed, as: Tag = 'h1', className }) {
  const reduced = usePrefersReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduced) {
      setCount(typed.length);
      return undefined;
    }
    let i = 0;
    let step = 1;
    let timer;
    const tick = () => {
      i += step;
      setCount(i);
      let wait = step > 0 ? 140 : 80;
      if (i >= typed.length) {
        step = -1;
        wait = 2600; // hold the full name
      } else if (i <= 0) {
        step = 1;
        wait = 500;
      }
      timer = setTimeout(tick, wait);
    };
    setCount(0);
    timer = setTimeout(tick, 650);
    return () => clearTimeout(timer);
  }, [typed, reduced]);

  return (
    <Tag className={className} aria-label={`${lead} ${typed}`.trim()}>
      <span aria-hidden="true">
        {lead}{' '}
        {/* The hidden remainder reserves the final width so the line never reflows. */}
        <span className="whitespace-nowrap">
          <span className="text-highlight">{typed.slice(0, count)}</span>
          <span className="animate-caret ml-0.5 inline-block h-[0.85em] w-[3px] translate-y-[0.08em] rounded-full bg-brand-600 dark:bg-brand-400" />
          <span className="invisible">{typed.slice(count)}</span>
        </span>
      </span>
    </Tag>
  );
}
