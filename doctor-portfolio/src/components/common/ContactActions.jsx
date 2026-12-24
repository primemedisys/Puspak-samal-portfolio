import { Mail, Phone } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import SocialIcon from '../ui/SocialIcon';
import { displayPhone, telHref, whatsappUrl } from '../../utils/contact';

/** One-tap call, WhatsApp and email cards at the top of the Contact page. */
export default function ContactActions() {
  const { contact } = usePortfolio();
  const phone = contact.phones?.[0];
  const wa = whatsappUrl(contact.whatsapp, 'Hello, I would like to enquire about a consultation.');
  const actions = [
    phone && { label: 'Call the clinic', value: phone.display || displayPhone(phone.tel), href: telHref(phone.tel), icon: <Phone className="size-5" aria-hidden="true" />, tone: 'tone-blue' },
    wa && { label: 'WhatsApp', value: 'Send a message', href: wa, external: true, icon: <SocialIcon id="whatsapp" className="size-5" />, tone: 'tone-green' },
    contact.email && { label: 'Email', value: contact.email, href: `mailto:${contact.email}`, icon: <Mail className="size-5" aria-hidden="true" />, tone: 'tone-purple' },
  ].filter(Boolean);
  if (!actions.length) return null;

  return (
    <div className="container-x pt-8">
      <ul className="grid gap-3 sm:grid-cols-3">
        {actions.map((a) => (
          <li key={a.label} className={a.tone}>
            <a href={a.href} {...(a.external && { target: '_blank', rel: 'noopener noreferrer' })} className="group card card-hover flex items-center gap-3 p-4">
              <span className="tone-chip grid size-11 shrink-0 place-items-center rounded-xl transition-transform group-hover:-rotate-6">{a.icon}</span>
              <span className="min-w-0 leading-tight">
                <span className="block text-[11px] font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">{a.label}</span>
                <span className="mt-1 block truncate text-sm font-semibold text-ink dark:text-white">{a.value}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
