import { Children, useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

/**
 * Horizontal carousel row used across the website.
 *  - previous/next buttons, native touch scrolling, mouse drag
 *  - optional auto-scroll (cards move right-to-left, or left-to-right with `reverse`), paused on hover, focus, touch, when off-screen,
 *    when the tab is hidden and for visitors who prefer reduced motion
 * Children are the cards; give them a fixed width (e.g. "w-64").
 */
export default function Rail({ label, children, autoScroll = false, reverse = false, speed = 28, className, trackClassName }) {
  const trackRef = useRef(null);
  const id = useId();
  const reduced = usePrefersReducedMotion();
  const [edges, setEdges] = useState({ start: true, end: false });
  const pausedRef = useRef(false);
  const visibleRef = useRef(false);
  const drag = useRef(null);
  const count = Children.count(children);

  const updateEdges = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return undefined;
    updateEdges();
    const ro = new ResizeObserver(updateEdges);
    ro.observe(el);
    el.addEventListener('scroll', updateEdges, { passive: true });
    const io = new IntersectionObserver(([entry]) => (visibleRef.current = entry.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => {
      ro.disconnect();
      io.disconnect();
      el.removeEventListener('scroll', updateEdges);
    };
  }, [updateEdges, count]);

  // Auto-scroll: moves `speed` px per second; at the end it waits, then glides back to the start.
  useEffect(() => {
    if (!autoScroll || reduced) return undefined;
    const el = trackRef.current;
    let raf;
    let last = performance.now();
    if (reverse) el.scrollLeft = el.scrollWidth - el.clientWidth;
    let pos = el.scrollLeft;
    let holdUntil = 0;
    let started = !reverse;
    const tick = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      const max = el.scrollWidth - el.clientWidth;
      // In reverse the row starts at its end; place it there once the cards have a width.
      if (!started && max > 4) {
        el.scrollLeft = max;
        pos = max;
        started = true;
      }
      const active = visibleRef.current && !pausedRef.current && !document.hidden && now > holdUntil && !drag.current;
      if (Math.abs(el.scrollLeft - pos) > 2) pos = el.scrollLeft; // the visitor scrolled manually
      if (active && max > 4) {
        const atEnd = reverse ? el.scrollLeft <= 1 : el.scrollLeft >= max - 1;
        if (atEnd) {
          holdUntil = now + 1800;
          pos = reverse ? max : 0;
          el.scrollTo({ left: pos, behavior: 'smooth' });
        } else {
          pos += ((reverse ? -speed : speed) * dt) / 1000;
          el.scrollLeft = pos;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [autoScroll, reduced, reverse, speed, count]);

  const step = (dir) => {
    const el = trackRef.current;
    const card = el.firstElementChild;
    const amount = card ? Math.max(card.getBoundingClientRect().width + 16, el.clientWidth * 0.8) : el.clientWidth * 0.8;
    el.scrollBy({ left: dir * amount, behavior: reduced ? 'auto' : 'smooth' });
  };

  // Mouse drag (touch devices already scroll natively).
  const onPointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    drag.current = { x: e.clientX, left: trackRef.current.scrollLeft, moved: false };
  };
  const onPointerMove = (e) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (Math.abs(dx) > 5) d.moved = true;
    if (d.moved) trackRef.current.scrollLeft = d.left - dx;
  };
  const endDrag = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.moved) {
      // Swallow the click that follows a drag so cards are not opened accidentally.
      const block = (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      trackRef.current?.addEventListener('click', block, { capture: true, once: true });
      setTimeout(() => trackRef.current?.removeEventListener('click', block, { capture: true }), 0);
    }
  };

  const pause = (v) => () => (pausedRef.current = v);
  const showControls = !(edges.start && edges.end);

  return (
    <div
      className={cn('group/rail relative', className)}
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={pause(true)}
      onMouseLeave={pause(false)}
      onFocusCapture={pause(true)}
      onBlurCapture={pause(false)}
      onTouchStart={pause(true)}
      onTouchEnd={() => setTimeout(() => (pausedRef.current = false), 2500)}
    >
      <div
        ref={trackRef}
        id={id}
        className={cn(
          'scrollbar-none -mx-1 flex gap-4 overflow-x-auto px-1 pt-1 pb-4 select-none',
          !autoScroll && 'snap-x snap-mandatory [&>*]:snap-start',
          '[&>*]:shrink-0',
          trackClassName
        )}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={endDrag}
      >
        {children}
      </div>
      {showControls && (
        <>
          <RailButton dir={-1} disabled={edges.start} onClick={() => step(-1)} controls={id} />
          <RailButton dir={1} disabled={edges.end} onClick={() => step(1)} controls={id} />
        </>
      )}
    </div>
  );
}

function RailButton({ dir, disabled, onClick, controls }) {
  const Icon = dir < 0 ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-controls={controls}
      aria-label={dir < 0 ? 'Previous' : 'Next'}
      className={cn(
        'glass absolute top-[calc(50%-8px)] z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full text-ink dark:text-white shadow-soft transition',
        'hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-300 hover:shadow-glow disabled:pointer-events-none disabled:opacity-0',
        dir < 0 ? '-left-3 sm:-left-4' : '-right-3 sm:-right-4'
      )}
    >
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}
