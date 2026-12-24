import { useEffect, useRef, useState } from 'react';
import { media } from '../../config/media';
import { gsap, useGSAP } from '../../utils/gsap';

const SEEN = 'introSeen';
let pending = (() => {
  try {
    return !sessionStorage.getItem(SEEN) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
})();

/** True while the opening screen still covers the page – the hero waits for it before animating in. */
export const introPending = () => pending;

/** Opening screen, shown once per browser session (never for reduced-motion visitors). */
export default function IntroLoader() {
  const [show, setShow] = useState(pending);
  const root = useRef(null);
  const timeline = useRef(null);

  const reveal = () => {
    if (!pending) return;
    pending = false;
    try {
      sessionStorage.setItem(SEEN, '1');
    } catch {
      /* private mode – the intro simply shows again */
    }
    window.dispatchEvent(new Event('intro:done'));
  };

  useEffect(() => {
    if (!show) return undefined;
    document.documentElement.style.overflow = 'hidden';
    // Never leave visitors stuck behind the screen.
    const safety = setTimeout(() => {
      reveal();
      setShow(false);
    }, 7000);
    return () => {
      clearTimeout(safety);
      document.documentElement.style.overflow = '';
    };
  }, [show]);

  useGSAP(
    () => {
      if (!show) return;
      const count = { v: 0 };
      const percent = root.current.querySelector('[data-percent]');
      timeline.current = gsap
        .timeline({ defaults: { ease: 'power3.out' }, onComplete: () => setShow(false) })
        .fromTo('[data-ring]', { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' }, 0)
        .from('[data-logo]', { scale: 0.7, autoAlpha: 0, duration: 0.9 }, 0.15)
        .from('[data-letter]', { yPercent: 110, duration: 0.7, stagger: 0.035 }, 0.45)
        .from('[data-rule]', { scaleX: 0, duration: 0.8 }, 1.1)
        .from('[data-sub]', { y: 12, autoAlpha: 0, duration: 0.6, stagger: 0.15 }, 1.25)
        .fromTo('[data-bar]', { scaleX: 0 }, { scaleX: 1, duration: 2.4, ease: 'power1.inOut' }, 0.1)
        .to(count, { v: 100, duration: 2.4, ease: 'power1.inOut', onUpdate: () => (percent.textContent = `${Math.round(count.v)}%`) }, 0.1)
        .to('[data-content]', { y: -30, autoAlpha: 0, duration: 0.45, ease: 'power2.in' }, 2.75)
        .add(reveal, 3.1)
        .to(root.current, { yPercent: -100, duration: 0.8, ease: 'power4.inOut' }, 3.05);
    },
    { scope: root, dependencies: [show] }
  );

  if (!show) return null;
  const skip = () => {
    reveal();
    gsap.to(root.current, { autoAlpha: 0, duration: 0.3, onComplete: () => setShow(false) });
    timeline.current?.pause();
  };

  return (
    <div ref={root} className="fixed inset-0 z-[100] grid place-items-center overflow-hidden bg-[radial-gradient(70%_60%_at_50%_40%,#ffffff,#dceffa)] dark:bg-[radial-gradient(70%_60%_at_50%_40%,#14233a,#0a0b0f)]">
      <div data-content className="flex flex-col items-center px-6 text-center">
        <div className="relative grid size-36 place-items-center sm:size-40">
          <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
            <circle cx="50" cy="50" r="47" fill="none" stroke="rgb(37 99 235 / 0.15)" strokeWidth="1" />
            <circle data-ring cx="50" cy="50" r="47" fill="none" stroke="#2563eb" strokeWidth="1.8" strokeLinecap="round" pathLength="1" strokeDasharray="1" />
          </svg>
          <span data-logo className="grid size-28 place-items-center rounded-full bg-white shadow-[0_20px_50px_-20px_rgb(37_99_235/0.6)] sm:size-32">
            <img src={media.logo} alt="" className="size-20 object-contain sm:size-24" />
          </span>
        </div>
        <p className="mt-7 overflow-hidden pb-1 text-[32px] leading-tight font-bold tracking-tight text-[#102c46] sm:text-5xl dark:text-white" aria-label="Dr. Pushpak Samal">
          {[...'Dr. Pushpak Samal'].map((letter, i) => (
            <span key={i} data-letter aria-hidden="true" className={i > 10 ? 'inline-block text-[#2563eb] dark:text-[#8ebcff]' : 'inline-block'}>
              {letter === ' ' ? '\u00a0' : letter}
            </span>
          ))}
        </p>
        <span data-rule className="mt-3 h-px w-56 bg-gradient-to-r from-transparent via-[#10b981] to-transparent" aria-hidden="true" />
        <p data-sub className="mt-3 text-[11px] font-semibold tracking-[0.28em] text-[#2563eb] uppercase sm:text-xs dark:text-[#8ebcff]">
          Orthopaedic &amp; Spine Surgeon
        </p>
        <p data-sub className="mt-2 text-[13px] text-[#536579] dark:text-slate-400">Your Spine, Your Strength, Our Care.</p>
        <div className="mt-8 h-[3px] w-56 overflow-hidden rounded-full bg-[#2563eb]/15" aria-hidden="true">
          <span data-bar className="block h-full origin-left bg-gradient-to-r from-[#2563eb] to-[#10b981]" />
        </div>
        <p data-percent className="mt-2 text-[11px] tabular-nums text-[#536579] dark:text-slate-400" aria-hidden="true">
          0%
        </p>
      </div>
      <button type="button" onClick={skip} className="absolute right-5 bottom-5 rounded-full border border-[#2563eb]/25 px-4 py-1.5 text-xs font-medium text-[#2563eb] hover:bg-white/60 dark:text-[#8ebcff] dark:hover:bg-white/10">
        Skip intro
      </button>
    </div>
  );
}
