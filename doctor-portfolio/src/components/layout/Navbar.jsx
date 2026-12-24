import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarCheck, LayoutDashboard, Menu, Phone, X } from 'lucide-react';
import { publicNav } from '../../config/navigation';
import { media, resolveMedia } from '../../config/media';
import { homeFor, useAuth } from '../../context/AuthContext';
import { usePortfolio } from '../../context/PortfolioContext';
import { useBooking } from '../common/BookingModal';
import { ScrollTrigger, useGSAP } from '../../utils/gsap';
import { displayPhone, telHref } from '../../utils/contact';
import Button from '../ui/Button';
import ThemeToggle from '../ui/ThemeToggle';
import { cn } from '../../utils/cn';

const shortName = (name = '') => name.replace(/^Prof\.?\s+/i, '');

function Brand() {
  const { profile } = usePortfolio();
  return (
    <Link to="/" className="group flex min-w-0 items-center gap-2.5" aria-label={`${profile.name} – home`}>
      <img
        src={resolveMedia(profile.avatar) || media.doctorAvatar}
        alt=""
        width="38"
        height="38"
        className="size-[38px] shrink-0 rounded-lg bg-brand-50 object-cover object-top ring-2 ring-white transition-transform duration-300 group-hover:scale-105 dark:ring-white/10"
      />
      <span className="min-w-0 leading-tight">
        <span className="block truncate text-sm font-semibold text-ink dark:text-white">{shortName(profile.name)}</span>
        <span className="block truncate text-[11px] text-slate-500 max-sm:text-[9.5px] dark:text-slate-400">{profile.title}</span>
      </span>
    </Link>
  );
}

/** Hairline inside the pill showing how far the page has been scrolled. */
function ScrollProgress() {
  const bar = useRef(null);
  useGSAP(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
      },
    });
    return () => st.kill();
  });
  return (
    <div className="pointer-events-none absolute inset-x-8 bottom-0 h-[2px] overflow-hidden rounded-full" aria-hidden="true">
      <div ref={bar} className="h-full origin-left scale-x-0 bg-brand-500" />
    </div>
  );
}

export default function Navbar({ overlay }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  const { user } = useAuth();
  const { contact } = usePortfolio();
  const { openBooking } = useBooking();
  const headerRef = useRef(null);
  const phone = contact.phones?.[0];
  // Staff who are signed in keep a shortcut here; the Login link itself lives in the footer.
  const items = user ? [...publicNav, { label: 'Dashboard', to: homeFor(user.role), icon: LayoutDashboard }] : publicNav;

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setScrolled(window.scrollY > 24));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onClick = (e) => !headerRef.current?.contains(e.target) && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open]);

  // Lightly glassed over the homepage hero; more opaque once the page scrolls.
  const solid = !overlay || scrolled || open;

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-full focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white">
        Skip to main content
      </a>
      <header ref={headerRef} className="pointer-events-none fixed inset-x-0 top-0 z-50 pt-2.5 sm:pt-3">
        <nav
          className={cn(
            'pointer-events-auto relative mx-auto flex h-14 w-[87%] items-center justify-between gap-3 rounded-full border pr-2 pl-2.5 backdrop-blur-xl transition-[background-color,box-shadow,border-color] duration-300',
            solid
              ? 'border-slate-200/80 bg-white/85 shadow-lg shadow-slate-900/10 dark:border-white/10 dark:bg-surface/85 dark:shadow-black/40'
              : 'border-white/60 bg-white/45 shadow-soft dark:border-white/10 dark:bg-surface/40'
          )}
          aria-label="Main"
        >
          <Brand />

          <ul className="hidden items-center lg:flex">
            {items.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    cn(
                      'relative block rounded-full px-2.5 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors xl:px-3',
                      isActive
                        ? 'text-brand-700 dark:text-brand-300'
                        : 'text-slate-700 hover:bg-brand-50/80 hover:text-brand-700 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-active"
                          className="absolute inset-0 rounded-full bg-brand-50 ring-1 ring-brand-100 dark:bg-brand-500/15 dark:ring-brand-400/25"
                          transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        />
                      )}
                      <span className="relative">{item.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle className="size-9" />
            <Button size="sm" iconLeft={CalendarCheck} onClick={() => openBooking()} className="h-9 max-sm:hidden">
              Book Appointment
            </Button>
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              className="grid size-9 place-items-center rounded-full border border-slate-200 bg-white/70 text-ink lg:hidden dark:border-white/15 dark:bg-white/5 dark:text-white"
              aria-label={open ? 'Close menu' : 'Open menu'}
              aria-expanded={open}
              aria-controls="mobile-menu"
            >
              {open ? <X className="size-5" /> : <Menu className="size-5" />}
            </button>
          </div>
          <ScrollProgress />
        </nav>

        <AnimatePresence>
          {open && (
            <motion.div
              id="mobile-menu"
              className="pointer-events-auto mx-auto mt-2 max-h-[calc(100dvh-5rem)] w-[87%] overflow-y-auto rounded-3xl border border-slate-200 bg-white/97 p-3 shadow-lift lg:hidden dark:border-white/10 dark:bg-surface/97"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            >
              <ul className="grid gap-0.5">
                {items.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.to === '/'}
                      className={({ isActive }) =>
                        cn(
                          'block rounded-2xl px-3.5 py-2.5 text-[15px] font-medium',
                          isActive
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                            : 'text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-white/5'
                        )
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
                <Button size="sm" iconLeft={CalendarCheck} onClick={() => openBooking()}>
                  Book Appointment
                </Button>
                {phone && (
                  <Button size="sm" variant="secondary" iconLeft={Phone} href={telHref(phone.tel)}>
                    {phone.display || displayPhone(phone.tel)}
                  </Button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}
