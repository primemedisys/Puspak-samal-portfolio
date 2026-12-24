// Register GSAP plugins once and re-export, so components import from one place.
// ScrollSmoother ships with the gsap package (no extra dependency).
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollSmoother } from 'gsap/ScrollSmoother';
import { useGSAP } from '@gsap/react';

gsap.registerPlugin(ScrollTrigger, ScrollSmoother, useGSAP);

/** Scrolls the public page (through ScrollSmoother when it is active). */
export function scrollToTarget(target, { offset = 88, smooth = true } = {}) {
  const smoother = ScrollSmoother.get();
  if (smoother) {
    if (typeof target === 'number') smoother.scrollTo(target, smooth);
    else smoother.scrollTo(target, smooth, `top ${offset}px`);
    return;
  }
  if (typeof target === 'number') window.scrollTo({ top: target, behavior: smooth ? 'smooth' : 'auto' });
  else target?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
}

export { gsap, ScrollTrigger, ScrollSmoother, useGSAP };
