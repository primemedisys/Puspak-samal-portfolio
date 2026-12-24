import { CalendarCheck, CalendarDays, Clock, IndianRupee, MapPin, Navigation, Building2, Phone } from 'lucide-react';
import { useBooking } from './BookingModal';
import Button from '../ui/Button';
import { displayPhone, telHref } from '../../utils/contact';
import { cn } from '../../utils/cn';
import { siteImages, sizedMedia } from '../../config/media';

// Bundled photos, matched by clinic name. A photo uploaded in the dashboard replaces the bundled one.
// `focus` keeps the signboard in view when the picture is cropped to fit the card.
const PHOTOS = [
  { match: /ortho ?spine/i, file: 'orthospinecareclinic.png', focus: 'center' },
  { match: /kims/i, file: 'KIMS-Super-Speciality-Hospital-Bhubaneswar-3.jpg', focus: '22% center' },
];

/**
 * Appointment card for one practice location. Unset details (fee, timings) are shown as
 * "contact the clinic" – never guessed.
 */
export default function ClinicCard({ clinic, index = 0, className }) {
  const { openBooking } = useBooking();
  const accent = index % 2 ? 'bg-accent-600' : 'bg-brand-600';
  const tone = index % 2 ? 'tone-green' : 'tone-blue';
  const row = 'flex gap-2.5 text-[13px] leading-snug';
  const icon = 'tone-text mt-0.5 size-4 shrink-0';
  const uploaded = sizedMedia(clinic.image, 800);
  const bundled = PHOTOS.find((p) => p.match.test(clinic.name));
  const photo = uploaded || siteImages[bundled?.file];

  return (
    <article className={cn('group card card-hover relative flex flex-col overflow-hidden rounded-xl sm:flex-row lg:flex-col xl:flex-row', tone, className)}>
      <span className={cn('absolute inset-x-0 top-0 z-10 h-1', accent)} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-base">{clinic.name}</h3>
          {clinic.role && <p className="mt-0.5 text-xs font-medium text-accent-700 dark:text-accent-300">{clinic.role}</p>}
        </div>
      </div>

      <ul className="mt-3 space-y-1.5">
        <li className={row}>
          <MapPin className={icon} aria-hidden="true" />
          <span>{clinic.address || 'Address: please contact the clinic.'}</span>
        </li>
        <li className={row}>
          <CalendarDays className={icon} aria-hidden="true" />
          <span>{clinic.days || 'Days: please contact the clinic.'}</span>
        </li>
        <li className={row}>
          <Clock className={icon} aria-hidden="true" />
          <span>{clinic.hours || 'Timings: please contact the clinic.'}</span>
        </li>
        <li className={row}>
          <IndianRupee className={icon} aria-hidden="true" />
          <span>{clinic.fee ? `Consultation fee: ${clinic.fee}` : <span className="text-slate-500 dark:text-slate-400">Contact the clinic for fee details.</span>}</span>
        </li>
        {clinic.phones?.length > 0 && (
          <li className={row}>
            <Phone className={icon} aria-hidden="true" />
            <span className="flex flex-wrap gap-x-3">
              {clinic.phones.map((p) => (
                <a key={p} href={telHref(p)} className="font-medium text-ink dark:text-white hover:text-brand-700 dark:hover:text-brand-300">
                  {displayPhone(p)}
                </a>
              ))}
            </span>
          </li>
        )}
      </ul>
      {clinic.note && <p className="mt-3 rounded-xl bg-slate-50 dark:bg-white/5 px-3 py-2 text-xs text-slate-500 dark:text-slate-400">{clinic.note}</p>}

      <div className="mt-auto flex flex-wrap gap-2 pt-3.5">
        {clinic.acceptingAppointments !== false ? (
          <Button size="sm" iconLeft={CalendarCheck} onClick={() => openBooking(clinic._id)}>
            Book Now
          </Button>
        ) : (
          <span className="inline-flex h-8 items-center rounded-full bg-amber-50 dark:bg-amber-500/10 px-3 text-xs font-medium text-amber-800 dark:text-amber-200">Online requests paused – please call</span>
        )}
        {clinic.mapUrl && (
          <Button size="sm" variant="secondary" iconLeft={Navigation} href={clinic.mapUrl}>
            Directions
          </Button>
        )}
      </div>
      </div>

      {/* Photo: fills the whole right side of the card (the whole width on phones). */}
      <div className="relative order-first aspect-[4/3] w-full shrink-0 overflow-hidden bg-brand-50 sm:order-last sm:aspect-auto sm:w-[42%] lg:order-first lg:aspect-[16/10] lg:w-full xl:order-last xl:aspect-auto xl:w-[42%] dark:bg-white/5">
        {photo ? (
          <img src={photo} alt={clinic.name} loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover transition-transform duration-500 group-hover:scale-[1.04]" style={{ objectPosition: uploaded ? 'center' : bundled.focus }} />
        ) : (
          <span className="absolute inset-0 grid place-content-center justify-items-center gap-2 p-3 text-center">
            <Building2 className="size-10 text-brand-300" aria-hidden="true" />
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Photo coming soon</span>
          </span>
        )}
      </div>
    </article>
  );
}
