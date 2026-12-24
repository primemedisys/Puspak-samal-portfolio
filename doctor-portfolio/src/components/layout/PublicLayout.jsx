import { useEffect, useLayoutEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Navbar from './Navbar';
import Footer from './Footer';
import FloatingActions from './FloatingActions';
import IntroLoader from '../common/IntroLoader';
import { PortfolioProvider } from '../../context/PortfolioContext';
import { BookingProvider } from '../common/BookingModal';
import { ScrollSmoother, ScrollTrigger, scrollToTarget } from '../../utils/gsap';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

/**
 * GSAP ScrollSmoother for mouse/trackpad users. Native scrolling is kept for touch devices and for visitors
 * who prefer reduced motion. Rendered first so its layout effect runs before any page creates ScrollTriggers.
 * Everything position:fixed (navbar, floating buttons, dialogs) lives outside #smooth-wrapper.
 */
function SmoothScroll({ enabled }) {
  useLayoutEffect(() => {
    if (!enabled) return undefined;
    const smoother = ScrollSmoother.create({
      wrapper: '#smooth-wrapper',
      content: '#smooth-content',
      smooth: 0.9,
      effects: false,
      smoothTouch: false,
    });
    document.documentElement.classList.add('has-smoother');
    // Content height changes when API data and images arrive – keep the scroll range in sync.
    let t;
    const ro = new ResizeObserver(() => {
      clearTimeout(t);
      t = setTimeout(() => ScrollTrigger.refresh(), 120);
    });
    ro.observe(document.getElementById('smooth-content'));
    return () => {
      clearTimeout(t);
      ro.disconnect();
      smoother.kill();
      document.documentElement.classList.remove('has-smoother');
    };
  }, [enabled]);
  return null;
}

function useSmoothEnabled() {
  const reduced = usePrefersReducedMotion();
  return !reduced && typeof window !== 'undefined' && window.matchMedia('(pointer: fine)').matches;
}

export default function PublicLayout() {
  const { pathname, hash } = useLocation();
  const reduced = usePrefersReducedMotion();
  const smooth = useSmoothEnabled();
  const isHome = pathname === '/';

  // New page → top. "#section" in the URL → that section (after the lazily loaded page has rendered).
  useEffect(() => {
    if (hash) {
      let tries = 0;
      const find = () => {
        const el = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (el) scrollToTarget(el, { smooth: !reduced });
        else if (tries++ < 20) setTimeout(find, 150);
      };
      requestAnimationFrame(find);
      return;
    }
    scrollToTarget(0, { smooth: false });
  }, [pathname, hash, reduced]);

  useEffect(() => {
    const id = setTimeout(() => ScrollTrigger.refresh(), 450);
    return () => clearTimeout(id);
  }, [pathname]);

  return (
    <PortfolioProvider>
      <BookingProvider>
        <IntroLoader />
        <SmoothScroll enabled={smooth} />
        <Navbar overlay={isHome} />
        <div id="smooth-wrapper">
          <div id="smooth-content" data-site className="flex min-h-dvh flex-col bg-white dark:bg-coal">
            <motion.main
              id="main"
              key={pathname}
              className={isHome ? 'flex-1' : 'flex-1 pt-20'}
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
            >
              <Outlet />
            </motion.main>
            <Footer />
          </div>
        </div>
        <FloatingActions />
      </BookingProvider>
    </PortfolioProvider>
  );
}
