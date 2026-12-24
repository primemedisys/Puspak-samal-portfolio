import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CalendarClock, ChevronRight, ChevronsUpDown, CircleX, ExternalLink, Hourglass, Inbox, LogOut, Menu, Search, Siren, X } from 'lucide-react';
import { adminModules, dashboardNav, portfolioNav, roleLabel, workspace } from '../../config/dashboardNav';
import { media } from '../../config/media';
import { homeFor, useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getDashboardStats } from '../../services/patientService';
import ThemeToggle from '../../components/ui/ThemeToggle';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

const initials = (name = '') =>
  name
    .replace(/^(prof\.?|dr\.?)\s+/gi, '')
    .replace(/^(prof\.?|dr\.?)\s+/gi, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

function SidebarContent({ nav, badges, onNavigate, space, modules, activeModule }) {
  return (
    <div className="flex h-full flex-col">
      <Link to="/" className="flex items-center gap-3 px-5 py-5" onClick={onNavigate}>
        <span className="grid size-10 place-items-center rounded-xl bg-white ring-1 ring-slate-200 dark:ring-white/10">
          <img src={media.logo} alt="" className="size-7" />
        </span>
        <span className="leading-tight">
          <span className="block text-sm font-bold text-ink dark:text-white">Dr. Pushpak Samal</span>
          <span className="block text-xs text-slate-500">{space.title}</span>
        </span>
      </Link>
      {modules ? (
        <div className="mx-4 mb-2 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-white/5" role="group" aria-label="Dashboard module">
          {modules.map((m) => (
            <Link
              key={m.id}
              to={m.to}
              aria-current={activeModule === m.id ? 'true' : undefined}
              onClick={onNavigate}
              className={cn(
                'rounded-lg px-2 py-1.5 text-center text-[12px] font-semibold transition',
                activeModule === m.id ? 'bg-white text-brand-700 shadow-soft dark:bg-slate-800 dark:text-white' : 'text-slate-500 hover:text-ink dark:hover:text-white'
              )}
            >
              {m.label}
            </Link>
          ))}
        </div>
      ) : (
        <p className={cn('mx-5 mb-2 rounded-lg bg-gradient-to-r px-2.5 py-1 text-[11px] font-bold tracking-wider text-white uppercase', space.accent)}>{space.title}</p>
      )}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2" aria-label="Dashboard">
        {nav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors',
                isActive ? 'text-brand-700 dark:text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-ink dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="dash-nav-active"
                    className="absolute inset-0 rounded-xl bg-brand-50 ring-1 ring-brand-100 dark:bg-white/10 dark:ring-white/10"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <item.icon className="relative size-[18px]" aria-hidden="true" />
                <span className="relative flex-1">{item.label}</span>
                {item.badge && badges[item.badge] > 0 && (
                  <span className="relative rounded-full bg-amber-500 px-2 py-0.5 text-[11px] font-bold text-white" aria-label={`${badges[item.badge]} need attention`}>
                    {badges[item.badge]}
                  </span>
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="m-3 rounded-2xl border border-slate-200 p-4 text-xs text-slate-500 dark:border-white/10">
        Patient data is confidential. Do not share screens or exports outside the clinic.
      </div>
    </div>
  );
}

function useClickOutside(open, setOpen) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);
  return ref;
}

const dropdown = {
  initial: { opacity: 0, y: -6, scale: 0.98 },
  animate: { opacity: 1, y: 0, scale: 1 },
  exit: { opacity: 0, y: -6, scale: 0.98 },
  transition: { duration: 0.15 },
};

export default function DashboardLayout() {
  const { user, logout, isAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduced = usePrefersReducedMotion();
  // The doctor switches between the AI Voice Agent module and the Portfolio (website) module.
  const activeModule = isAdmin && pathname.startsWith('/admin/portfolio') ? 'portfolio' : 'ai';
  const nav = activeModule === 'portfolio' ? portfolioNav : dashboardNav[user.role];
  const modules = isAdmin ? adminModules : null;
  const space = workspace[user.role];
  const base = homeFor(user.role);

  const [drawer, setDrawer] = useState(false);
  const [menu, setMenu] = useState(false);
  const [bell, setBell] = useState(false);
  const [stats, setStats] = useState(null);
  const [query, setQuery] = useState('');
  const menuRef = useClickOutside(menu, setMenu);
  const bellRef = useClickOutside(bell, setBell);

  // Live counts for sidebar badges and notifications (refreshed every minute and after key actions).
  const refreshBadges = useCallback(async () => {
    try {
      setStats(await getDashboardStats());
    } catch {
      // Optional – pages show their own errors.
    }
  }, []);

  useEffect(() => {
    refreshBadges();
    const id = setInterval(refreshBadges, 60000);
    return () => clearInterval(id);
  }, [refreshBadges]);

  useEffect(() => {
    setDrawer(false);
    setMenu(false);
    setBell(false);
  }, [pathname]);

  const badges = {
    pendingStaff: stats?.staff?.pending || 0,
    followUpsDue: stats ? stats.followUps.today + stats.followUps.overdue : 0,
    chatAttention: stats?.chat?.needsAttention || 0,
  };

  const notifications = stats
    ? [
        { n: stats.chat?.needsAttention || 0, text: `${stats.chat?.needsAttention} chat conversation(s) flagged by the AI`, to: `${base}/chat`, icon: Siren },
        { n: stats.followUps.overdue, text: `${stats.followUps.overdue} overdue follow-up${stats.followUps.overdue === 1 ? '' : 's'}`, to: `${base}/follow-ups?tab=overdue`, icon: CalendarClock },
        { n: stats.followUps.today, text: `${stats.followUps.today} follow-up${stats.followUps.today === 1 ? '' : 's'} due today`, to: `${base}/follow-ups?tab=today`, icon: CalendarClock },
        { n: stats.calls.today.failed + stats.calls.today.no_answer, text: `${stats.calls.today.failed + stats.calls.today.no_answer} failed or unanswered call(s) today`, to: `${base}/calls`, icon: CircleX },
        ...(isAdmin ? [{ n: stats.staff?.pending || 0, text: `${stats.staff?.pending} receptionist(s) awaiting approval`, to: `${base}/staff`, icon: Hourglass }] : []),
        { n: stats.enquiries.new, text: `${stats.enquiries.new} new website enquir${stats.enquiries.new === 1 ? 'y' : 'ies'}`, to: base, icon: Inbox },
      ].filter((x) => x.n > 0)
    : [];

  // Breadcrumb label: longest matching nav item, with names for detail pages.
  const current = [...nav].sort((a, b) => b.to.length - a.to.length).find((n) => pathname.startsWith(n.to)) || nav[0];
  const detail = /\/patients\/[^/]+$/.test(pathname) ? 'Patient' : /\/calls\/(?!history)[^/]+$/.test(pathname) ? 'Call details' : null;
  const crumbParent = detail ? (detail === 'Patient' ? nav.find((n) => n.to.endsWith('/patients')) : nav.find((n) => n.to.endsWith('/calls/history'))) : null;

  const onSearch = (e) => {
    e.preventDefault();
    if (!query.trim()) return;
    navigate(`${base}/patients?search=${encodeURIComponent(query.trim())}`);
    setQuery('');
  };

  const onLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-slate-50 dark:bg-night">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block dark:border-white/10 dark:bg-slate-950">
        <SidebarContent nav={nav} badges={badges} space={space} modules={modules} activeModule={activeModule} />
      </aside>

      <AnimatePresence>
        {drawer && (
          <>
            <motion.div className="fixed inset-0 z-40 bg-ink/50 backdrop-blur-sm lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl lg:hidden dark:bg-slate-950"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard menu"
            >
              <button type="button" onClick={() => setDrawer(false)} className="absolute top-5 right-4 grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5" aria-label="Close menu">
                <X className="size-5" />
              </button>
              <SidebarContent nav={nav} badges={badges} space={space} modules={modules} activeModule={activeModule} onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b border-slate-200 bg-white/80 px-4 backdrop-blur-xl sm:gap-3 sm:px-6 dark:border-white/10 dark:bg-slate-950/70">
          <button type="button" onClick={() => setDrawer(true)} className="grid size-10 shrink-0 place-items-center rounded-xl border border-slate-200 lg:hidden dark:border-white/10" aria-label="Open menu">
            <Menu className="size-5" />
          </button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-sm">
              <li className="hidden text-slate-500 xl:block">{roleLabel[user.role]}</li>
              <li className="hidden xl:block" aria-hidden="true">
                <ChevronRight className="size-3.5 text-slate-400" />
              </li>
              {detail && crumbParent ? (
                <>
                  <li className="hidden sm:block">
                    <Link to={crumbParent.to} className="text-slate-500 hover:text-brand-700 dark:hover:text-brand-300">
                      {crumbParent.label}
                    </Link>
                  </li>
                  <li className="hidden sm:block" aria-hidden="true">
                    <ChevronRight className="size-3.5 text-slate-400" />
                  </li>
                  <li className="truncate font-semibold text-ink dark:text-white" aria-current="page">
                    {detail}
                  </li>
                </>
              ) : (
                <li className="truncate font-semibold text-ink dark:text-white" aria-current="page">
                  {current.label}
                </li>
              )}
            </ol>
          </nav>

          {nav.some((n) => n.to.endsWith('/patients')) && (
            <form onSubmit={onSearch} role="search" className="relative hidden md:block">
              <label htmlFor="dash-search" className="sr-only">
                Search patients
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                id="dash-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search patients…"
                className="h-10 w-56 rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm focus:w-72 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/15 focus:outline-none motion-safe:transition-[width] dark:border-white/10 dark:bg-white/5 dark:focus:bg-slate-900"
              />
            </form>
          )}

          <Link to="/" className="hidden items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 xl:inline-flex dark:text-slate-300 dark:hover:bg-white/5">
            Website <ExternalLink className="size-3.5" aria-hidden="true" />
          </Link>

          <div className="relative" ref={bellRef}>
            <button
              type="button"
              onClick={() => setBell((b) => !b)}
              className="relative grid size-10 place-items-center rounded-full border border-slate-200 text-slate-600 hover:text-brand-700 dark:border-white/15 dark:text-slate-300"
              aria-haspopup="menu"
              aria-expanded={bell}
              aria-label={`Notifications${notifications.length ? ` (${notifications.length})` : ''}`}
            >
              <Bell className="size-[18px]" />
              {notifications.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 grid size-4 place-items-center rounded-full bg-red-500 text-[10px] font-bold text-white">{notifications.length}</span>
              )}
            </button>
            <AnimatePresence>
              {bell && (
                <motion.div {...dropdown} role="menu" className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift dark:border-white/10 dark:bg-slate-900">
                  <p className="border-b border-slate-100 px-4 py-3 text-sm font-bold dark:border-white/10">Needs attention</p>
                  {notifications.length === 0 ? (
                    <p className="px-4 py-6 text-center text-sm text-slate-500">You’re all caught up.</p>
                  ) : (
                    <ul>
                      {notifications.map((nItem) => (
                        <li key={nItem.text}>
                          <Link role="menuitem" to={nItem.to} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-slate-50 dark:hover:bg-white/5">
                            <nItem.icon className="size-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                            {nItem.text}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <ThemeToggle className="max-sm:hidden" />

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenu((m) => !m)}
              className="flex items-center gap-2 rounded-xl p-1 pr-2 hover:bg-slate-100 dark:hover:bg-white/5"
              aria-haspopup="menu"
              aria-expanded={menu}
              aria-label="Account menu"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 text-xs font-bold text-white">{initials(user.name)}</span>
              <span className="hidden text-left leading-tight 2xl:block">
                <span className="block max-w-[10rem] truncate text-sm font-semibold text-ink dark:text-white">{user.name}</span>
                <span className="block text-xs text-slate-500">{roleLabel[user.role]}</span>
              </span>
              <ChevronsUpDown className="hidden size-4 text-slate-400 sm:block" aria-hidden="true" />
            </button>
            <AnimatePresence>
              {menu && (
                <motion.div {...dropdown} role="menu" className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lift dark:border-white/10 dark:bg-slate-900">
                  <div className="border-b border-slate-100 p-4 dark:border-white/10">
                    <p className="truncate text-sm font-semibold text-ink dark:text-white">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <div className="flex items-center justify-between px-4 py-2 sm:hidden">
                    <span className="text-sm">Theme</span>
                    <ThemeToggle />
                  </div>
                  <button type="button" role="menuitem" onClick={onLogout} className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10">
                    <LogOut className="size-4" aria-hidden="true" /> Log out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </header>

        <motion.main
          key={pathname}
          className="p-4 sm:p-6 lg:p-8"
          initial={reduced ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        >
          <Outlet context={{ refreshBadges }} />
        </motion.main>
      </div>
    </div>
  );
}
