import { Mail, MapPin, Phone } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import EnquiryForm from '../common/EnquiryForm';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';
import SocialIcon from '../ui/SocialIcon';
import { displayPhone, telHref, whatsappUrl } from '../../utils/contact';

/** Compact contact block: doctor, clinics, phone/email/WhatsApp, map and the enquiry form. */
export default function ContactSection({ headingLevel = 'h2' }) {
  const { profile, contact, clinics } = usePortfolio();
  const wa = whatsappUrl(contact.whatsapp);
  const map = clinics.find((c) => c.mapEmbed);
  const item = 'flex gap-3 text-[13.5px]';

  return (
    <section id="contact" className="section-y bg-slate-50/70 dark:bg-white/[0.02]" aria-labelledby="contact-title">
      <div className="container-x">
        <SectionHeading id="contact-title" as={headingLevel} eyebrow="Contact" title="Get in" highlight="touch" description="Questions about treatment or timings? Send a message and the clinic team will reply." />
        <Reveal className="mt-6 grid gap-5 lg:grid-cols-[0.9fr_1.1fr]" selector="[data-reveal]">
          <div data-reveal className="card flex flex-col gap-4 p-5">
            <div>
              <p className="font-semibold text-ink dark:text-white">{profile.name}</p>
              {profile.designation && <p className="text-xs text-slate-500 dark:text-slate-400">{profile.designation}</p>}
            </div>
            <ul className="space-y-3">
              {clinics.map((c) => (
                <li key={c._id} className={item}>
                  <MapPin className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>
                    <span className="font-medium text-ink dark:text-white">{c.name}</span>
                    {c.address && <span className="block text-slate-500 dark:text-slate-400">{c.address}</span>}
                    {c.mapUrl && (
                      <a href={c.mapUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-brand-700 dark:text-brand-300 hover:underline">
                        Open in Google Maps
                      </a>
                    )}
                  </span>
                </li>
              ))}
              {contact.phones?.map((p) => (
                <li key={p.tel}>
                  <a href={telHref(p.tel)} className={`${item} font-medium text-ink dark:text-white hover:text-brand-700 dark:hover:text-brand-300`}>
                    <Phone className="mt-0.5 size-4 text-brand-600" aria-hidden="true" /> {p.display || displayPhone(p.tel)}
                  </a>
                </li>
              ))}
              {contact.email && (
                <li>
                  <a href={`mailto:${contact.email}`} className={`${item} break-all text-ink dark:text-white hover:text-brand-700 dark:hover:text-brand-300`}>
                    <Mail className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" /> {contact.email}
                  </a>
                </li>
              )}
              {wa && (
                <li>
                  <a href={wa} target="_blank" rel="noopener noreferrer" className={`${item} font-medium text-accent-700 dark:text-accent-300 hover:underline`}>
                    <SocialIcon id="whatsapp" className="mt-0.5 size-4" /> Chat on WhatsApp
                  </a>
                </li>
              )}
            </ul>
            {map && (
              <iframe
                title={`Map – ${map.name}`}
                src={map.mapEmbed}
                className="h-52 w-full rounded-xl border border-slate-200 dark:border-white/10"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            )}
          </div>
          <div data-reveal>
            <EnquiryForm />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
