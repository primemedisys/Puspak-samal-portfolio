import { Link } from 'react-router-dom';
import { LayoutDashboard, LogIn, Mail, MapPin, Phone } from 'lucide-react';
import { DEVELOPER, footerLinks } from '../../config/navigation';
import { media, resolveMedia } from '../../config/media';
import { homeFor, useAuth } from '../../context/AuthContext';
import { usePortfolio } from '../../context/PortfolioContext';
import SocialIcon from '../ui/SocialIcon';
import { SOCIAL_LABELS, displayPhone, telHref, whatsappUrl } from '../../utils/contact';
import { SOCIAL_BRANDS } from '../../config/social';

const linkCls = 'text-[13px] text-slate-300 transition-colors hover:text-white';
const headingCls = 'mb-3 text-[11px] font-semibold tracking-[0.18em] text-accent-300 uppercase dark:text-purple-300';

export default function Footer() {
  const { user } = useAuth();
  const { profile, contact, social, services, clinics } = usePortfolio();
  const expertise = services.filter((s) => s.group === 'clinic').slice(0, 5);
  const wa = whatsappUrl(contact.whatsapp);
  const socials = [...Object.entries(social).filter(([, url]) => url), ...(wa ? [['whatsapp', wa]] : [])];
  const StaffIcon = user ? LayoutDashboard : LogIn;

  return (
    // Deep navy in light mode; a slightly lifted charcoal in dark mode so it stays distinct from the page.
    <footer className="bg-ink text-slate-300 dark:border-t dark:border-white/10 dark:bg-[#101218]">
      <div className="container-x grid gap-8 py-10 max-sm:grid-cols-2 max-sm:gap-x-4 max-sm:gap-y-6 max-sm:py-7 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div className="max-sm:col-span-2">
          <Link to="/" className="flex items-center gap-3">
            <img src={resolveMedia(profile.avatar) || media.doctorAvatar} alt="" width="42" height="42" loading="lazy" className="size-[42px] rounded-lg bg-white object-cover object-top" />
            <span className="leading-tight">
              <span className="block font-semibold text-white">{profile.name}</span>
              <span className="block text-xs text-slate-400">{profile.title}</span>
            </span>
          </Link>
          {profile.designation && (
            <p className="mt-3 text-[13px] leading-relaxed text-slate-400">
              {profile.designation}
              {profile.affiliation ? `, ${profile.affiliation}` : ''}.
            </p>
          )}
          {socials.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-2">
              {socials.map(([id, url]) => (
                <li key={id}>
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={SOCIAL_LABELS[id] || 'WhatsApp'}
                    style={{ '--brand': SOCIAL_BRANDS[id] }}
                    className="grid size-9 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition hover:-translate-y-0.5 hover:border-transparent hover:[background:var(--brand)]"
                  >
                    <SocialIcon id={id} className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <nav aria-label="Quick links">
          <h2 className={headingCls}>Quick links</h2>
          <ul className="space-y-1.5">
            {footerLinks.map((l) => (
              <li key={l.to}>
                <Link to={l.to} className={linkCls}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Clinical expertise">
          <h2 className={headingCls}>Clinical expertise</h2>
          <ul className="space-y-1.5">
            {expertise.map((s) => (
              <li key={s.slug}>
                <Link to={`/services/${s.slug}`} className={linkCls}>
                  {s.title}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/services" className="text-[13px] font-semibold text-brand-300 hover:underline">
                All services →
              </Link>
            </li>
          </ul>
        </nav>

        <div className="max-sm:col-span-2">
          <h2 className={headingCls}>Contact</h2>
          <ul className="space-y-2.5 text-[13px]">
            {clinics.slice(0, 2).map((c) => (
              <li key={c._id} className="flex gap-2.5">
                <MapPin className="mt-0.5 size-4 shrink-0 text-accent-400" aria-hidden="true" />
                <span>
                  <span className="font-medium text-white">{c.name}</span>
                  {c.address && <span className="block text-slate-400">{c.address}</span>}
                </span>
              </li>
            ))}
            {contact.phones?.map((p) => (
              <li key={p.tel}>
                <a href={telHref(p.tel)} className={`${linkCls} inline-flex items-center gap-2.5`}>
                  <Phone className="size-4 text-accent-400" aria-hidden="true" /> {p.display || displayPhone(p.tel)}
                </a>
              </li>
            ))}
            {contact.email && (
              <li>
                <a href={`mailto:${contact.email}`} className={`${linkCls} inline-flex items-center gap-2.5 break-all`}>
                  <Mail className="size-4 shrink-0 text-accent-400" aria-hidden="true" /> {contact.email}
                </a>
              </li>
            )}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-4 text-xs text-slate-400 max-sm:text-center max-sm:text-[11px] md:flex-row md:items-center md:justify-between md:gap-6">
          <p className="max-w-xl">
            Information on this website is general and is not medical advice. It does not replace a consultation. In an emergency, call 108 or visit the nearest hospital.
          </p>
          <p>© {new Date().getFullYear()} {profile.name}. All rights reserved.</p>
        </div>
      </div>

      {/* Developer credit on the left, staff login on the right. Extra bottom space keeps both clear of the floating buttons. */}
      <div className="border-t border-white/10">
        <div className="container-x flex items-center justify-between gap-3 py-4 text-xs text-slate-400 max-md:pb-20 max-sm:text-[11px]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span>
              Designed &amp; Developed by <span className="font-semibold text-brand-300">{DEVELOPER.name}</span>
            </span>
            <span className="flex gap-2">
              {['github', 'linkedin']
                .filter((id) => DEVELOPER[id])
                .map((id) => (
                  <a key={id} href={DEVELOPER[id]} target="_blank" rel="noopener noreferrer" aria-label={`${DEVELOPER.name} on ${SOCIAL_LABELS[id] || 'GitHub'}`} className="grid size-7 place-items-center rounded-full border border-white/15 text-white transition hover:border-brand-300 hover:text-brand-300">
                    <SocialIcon id={id} className="size-3.5" />
                  </a>
                ))}
            </span>
          </div>
          <Link to={user ? homeFor(user.role) : '/login'} className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 font-medium text-slate-300 transition hover:border-brand-300 hover:text-white">
            <StaffIcon className="size-3.5" aria-hidden="true" /> {user ? 'Dashboard' : 'Login'}
          </Link>
        </div>
      </div>
    </footer>
  );
}
