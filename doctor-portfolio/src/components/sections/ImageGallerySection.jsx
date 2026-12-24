import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ImageOff, Pause, Play, X } from 'lucide-react';
import imageGallery from '../../data/imageGallery';
import { resolveMedia } from '../../config/media';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

const INTERVAL = 3500; // ms between automatic moves

const urlOf = (ref) => (ref?.startsWith('/') ? ref : resolveMedia(ref));
const ITEMS = [...imageGallery].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
// Five positions are visible plus one hidden on each side, so short lists are repeated to fill seven slots.
const SLOTS = ITEMS.length > 1 ? Array.from({ length: Math.ceil(7 / ITEMS.length) }, () => ITEMS).flat() : ITEMS;

// How each position looks: front, the two sides, the two at the back, and the hidden ones waiting to enter.
const LAYOUT = [
  { x: 0, scale: 1, opacity: 1, blur: 0, z: 40 },
  { x: 56, scale: 0.82, opacity: 0.75, blur: 1.5, z: 30 },
  { x: 100, scale: 0.64, opacity: 0.45, blur: 3.5, z: 20 },
  { x: 118, scale: 0.5, opacity: 0, blur: 5, z: 10 },
];

/** -2 … 2 are on screen; 0 is the front. */
function offsetOf(i, active) {
  const n = SLOTS.length;
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

/** Image that turns into a neutral tile when the file is missing. */
function GalleryImage({ src, alt, className, fallbackClassName, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <span className={cn('grid place-items-center gap-2 bg-slate-100 text-slate-400 dark:bg-white/5', fallbackClassName)}>
        <ImageOff className="size-7" aria-hidden="true" />
        <span className="text-xs">Image not available</span>
      </span>
    );
  }
  return <img src={src} alt={alt} onError={() => setFailed(true)} draggable="false" className={className} {...rest} />;
}

/**
 * Image gallery (src/data/imageGallery.js): a layered five-position carousel that rotates by itself.
 * Any number of photos works; only the few near the front are rendered and downloaded.
 */
export default function ImageGallerySection() {
  const reduced = usePrefersReducedMotion();
  const stage = useRef(null);
  const swipe = useRef(null);
  const swiped = useRef(false);
  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(null);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState(false);
  const [inView, setInView] = useState(false);
  const count = SLOTS.length;
  const auto = playing && !hover && inView && open === null && !reduced && count > 1;

  const go = useCallback((dir) => setActive((i) => (i + dir + count) % count), [count]);

  useEffect(() => {
    if (!stage.current) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.3 });
    io.observe(stage.current);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!auto) return undefined;
    const t = setTimeout(() => !document.hidden && go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [auto, active, go]);

  const close = useCallback(() => setOpen(null), []);

  if (!count) return null;
  const current = SLOTS[active];

  return (
    <section id="image-gallery" className="section-y overflow-hidden" aria-labelledby="image-gallery-title">
      <div className="container-x">
        <SectionHeading id="image-gallery-title" align="center" eyebrow="Gallery" title="Moments from" highlight="practice" description="From the operation theatre and award ceremonies." />

        <Reveal className="mt-8">
          <div
            ref={stage}
            className="relative mx-auto aspect-square w-[min(70vw,420px)] touch-pan-y select-none"
            role="region"
            aria-roledescription="carousel"
            aria-label="Image gallery"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight') go(1);
              if (e.key === 'ArrowLeft') go(-1);
            }}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(true)}
            onPointerLeave={() => setHover(false)}
            onPointerDown={(e) => {
              swiped.current = false;
              swipe.current = e.clientX;
            }}
            onPointerUp={(e) => {
              const dx = e.clientX - (swipe.current ?? e.clientX);
              swipe.current = null;
              if (Math.abs(dx) > 40) {
                swiped.current = true;
                go(dx < 0 ? 1 : -1);
              }
            }}
          >
            {SLOTS.map((item, i) => {
              const d = offsetOf(i, active);
              if (Math.abs(d) > 3) return null;
              const look = LAYOUT[Math.abs(d)];
              const front = d === 0;
              return (
                <button
                  key={i}
                  type="button"
                  tabIndex={front ? 0 : -1}
                  aria-hidden={!front}
                  aria-label={`View image: ${item.title}`}
                  onClick={() => {
                    if (swiped.current) return;
                    if (front) setOpen(i % ITEMS.length);
                    else setActive(i);
                  }}
                  className={cn('card absolute inset-0 overflow-hidden rounded-xl p-2 transition-[transform,opacity,filter] duration-700 ease-out motion-reduce:transition-none', front && 'border-brand-300 shadow-[0_30px_60px_-25px_rgb(37_99_235/0.55)]')}
                  style={{ transform: `translateX(${Math.sign(d) * look.x}%) scale(${look.scale})`, opacity: look.opacity, filter: `blur(${look.blur}px)`, zIndex: look.z, pointerEvents: look.opacity ? undefined : 'none' }}
                >
                  <GalleryImage
                    src={urlOf(item.thumb || item.src)}
                    alt={front ? item.title : ''}
                    loading="lazy"
                    decoding="async"
                    className="size-full rounded-lg bg-slate-50 object-contain dark:bg-white/5"
                    fallbackClassName="size-full rounded-lg"
                  />
                </button>
              );
            })}
          </div>
        </Reveal>

        <p className="mt-4 text-center font-semibold text-ink dark:text-white">{current.title}</p>
        {current.description && <p className="mt-0.5 text-center text-[13.5px] text-slate-500 dark:text-slate-400">{current.description}</p>}
        {count > 1 && (
          <div className="mt-3 flex items-center justify-center gap-3">
            <Arrow label="Previous image" icon={ChevronLeft} onClick={() => go(-1)} />
            {!reduced && <Arrow label={playing ? 'Pause rotation' : 'Start rotation'} icon={playing ? Pause : Play} onClick={() => setPlaying((p) => !p)} />}
            <span className="min-w-12 text-center text-xs text-slate-500 dark:text-slate-400">
              {(active % ITEMS.length) + 1} / {ITEMS.length}
            </span>
            <Arrow label="Next image" icon={ChevronRight} onClick={() => go(1)} />
          </div>
        )}
      </div>
      <Lightbox index={open} setIndex={setOpen} onClose={close} />
    </section>
  );
}

function Arrow({ label, icon: Icon, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} title={label} className="glass grid size-10 place-items-center rounded-full text-ink shadow-soft transition hover:text-brand-700 hover:shadow-glow dark:text-white dark:hover:text-brand-300">
      <Icon className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Full-size preview. The large file is requested only when this opens. */
function Lightbox({ index, setIndex, onClose }) {
  const isOpen = index !== null;
  const closeRef = useRef(null);
  const boxRef = useRef(null);
  const move = useCallback((d) => setIndex((i) => (i + d + ITEMS.length) % ITEMS.length), [setIndex]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
      if (e.key === 'Tab') {
        // keep keyboard focus inside the dialog
        const list = [...boxRef.current.querySelectorAll('button')];
        const at = list.indexOf(document.activeElement);
        e.preventDefault();
        list[(at + (e.shiftKey ? -1 : 1) + list.length) % list.length]?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    requestAnimationFrame(() => closeRef.current?.focus());
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [isOpen, move, onClose]);

  const item = isOpen ? ITEMS[index] : null;
  const btn = 'grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur transition hover:bg-white/30';

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          ref={boxRef}
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
          className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-black/90 p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={(e) => e.target === e.currentTarget && onClose()}
        >
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className={cn(btn, 'absolute top-3 right-3')}>
            <X className="size-5" />
          </button>
          <motion.div
            key={index}
            className="touch-none"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.25 }}
            drag={ITEMS.length > 1 ? 'x' : false}
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_e, info) => Math.abs(info.offset.x) > 60 && move(info.offset.x < 0 ? 1 : -1)}
          >
            <GalleryImage src={urlOf(item.src)} alt={item.title} className="max-h-[72dvh] max-w-[92vw] rounded-xl object-contain" fallbackClassName="size-64 rounded-xl" />
          </motion.div>
          <div className="mt-3 max-w-xl text-center text-white" aria-live="polite">
            <p className="text-sm font-semibold">{item.title}</p>
            {item.description && <p className="mt-0.5 text-[13px] text-white/70">{item.description}</p>}
          </div>
          {ITEMS.length > 1 && (
            <div className="mt-3 flex items-center gap-4">
              <button type="button" onClick={() => move(-1)} aria-label="Previous image" className={btn}>
                <ChevronLeft className="size-5" />
              </button>
              <span className="text-xs text-white/70">
                {index + 1} / {ITEMS.length}
              </span>
              <button type="button" onClick={() => move(1)} aria-label="Next image" className={btn}>
                <ChevronRight className="size-5" />
              </button>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
