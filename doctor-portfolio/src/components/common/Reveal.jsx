import { useRef } from 'react';
import { gsap, useGSAP } from '../../utils/gsap';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/**
 * Scroll-based reveal (GSAP ScrollTrigger).
 * Animates the wrapper, or – when `selector` is given – each matching child with a stagger.
 * Does nothing when the visitor prefers reduced motion.
 */
export default function Reveal({ as: Tag = 'div', selector, y = 24, stagger = 0.08, delay = 0, className, children, ...rest }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion();

  useGSAP(
    () => {
      if (reduced || !ref.current) return;
      const targets = selector ? ref.current.querySelectorAll(selector) : ref.current;
      gsap.from(targets, {
        y,
        autoAlpha: 0,
        duration: 0.7,
        delay,
        stagger: selector ? stagger : 0,
        ease: 'power3.out',
        clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: ref.current, start: 'top 90%', once: true },
      });
    },
    { scope: ref, dependencies: [reduced] }
  );

  return (
    <Tag ref={ref} className={className} {...rest}>
      {children}
    </Tag>
  );
}
