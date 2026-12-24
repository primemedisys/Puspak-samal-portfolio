import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CalendarCheck, Clock3, GraduationCap, MessageCircle } from 'lucide-react';
import { HERO } from '../../data/heroContent';
import { introPending } from '../common/IntroLoader';
import { useBooking } from '../common/BookingModal';
import TypedName from '../common/TypedName';
import Button from '../ui/Button';
import SocialIcon from '../ui/SocialIcon';
import { SOCIAL_LABELS } from '../../utils/contact';
import { media, resolveMedia } from '../../config/media';
import { gsap, useGSAP } from '../../utils/gsap';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

const SOCIAL_ORDER = ['linkedin', 'facebook', 'instagram', 'youtube'];
// Small dots drifting around the portrait: position, size, colour and delay.
const PARTICLES = [
  ['-top-3 left-6', 'size-1.5', 'bg-brand-500', '0s'],
  ['top-4 -right-6', 'size-2.5', 'bg-brand-600', '-2s'],
  ['bottom-2 -left-7', 'size-2', 'bg-accent-500', '-4s'],
  ['-bottom-5 right-8', 'size-1.5', 'bg-brand-400', '-1s'],
  ['top-1/2 -left-10', 'size-1', 'bg-accent-400', '-3s'],
];

/**
 * Homepage hero: full-screen slide videos (poster image as fallback), doctor information on the left, a
 * circular portrait top right, the "Follow" panel bottom right and the current slide's service at the bottom.
 * All its content is fixed in src/data/heroContent.js.
 *
 * Video policy: muted + playsInline, one video plays at a time, playback stops while the hero is out of
 * view. No autoplay for reduced-motion visitors.
 */
export default function HeroSection() {
  // Fixed content: the hero does not depend on the backend.
  const { hero, profile, social, clinics } = HERO;
  const { openBooking } = useBooking();
  const reduced = usePrefersReducedMotion();
  const slides = hero.slides;
  const interval = hero.intervalSec;
  const playing = hero.autoplay && !reduced;

  const root = useRef(null);
  const videos = useRef([]);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(true);
  const [failed, setFailed] = useState({});

  // Pause everything while the hero is mostly off-screen.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio > 0.3), { threshold: [0, 0.3, 0.6] });
    io.observe(root.current);
    return () => io.disconnect();
  }, []);

  // Only the active slide's video plays.
  useEffect(() => {
    videos.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && playing && inView) {
        v.play().catch(() => {}); // the browser may refuse autoplay – the poster stays visible
      } else {
        v.pause();
      }
    });
  }, [active, playing, inView, slides.length]);

  useEffect(() => {
    const v = videos.current[active];
    if (v) v.currentTime = 0;
  }, [active]);

  // Cross-fade between slides, with a slow zoom on the visible one.
  useGSAP(
    () => {
      gsap.utils.toArray('[data-slide]', root.current).forEach((el, i) => {
        gsap.to(el, { autoAlpha: i === active ? 1 : 0, duration: reduced ? 0 : 1.2, ease: 'power2.out', overwrite: 'auto' });
        if (i === active && !reduced) gsap.fromTo(el, { scale: 1 }, { scale: 1.07, duration: interval + 2, ease: 'none', overwrite: 'auto' });
      });
    },
    { scope: root, dependencies: [active, slides.length, reduced, interval] }
  );

  // Entrance: badge → name → details, then the portrait and follow panel. Waits for the intro screen.
  const socials = SOCIAL_ORDER.filter((id) => social[id]);
  useGSAP(
    () => {
      if (reduced) return undefined;
      const clear = 'transform,opacity,visibility';
      const tl = gsap
        .timeline({ paused: introPending(), delay: 0.1 })
        .from('[data-hero-item]', { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.11, ease: 'power3.out', clearProps: clear }, 0)
        .from('[data-hero-photo] > *', { scale: 0.85, autoAlpha: 0, duration: 0.9, ease: 'power3.out', clearProps: clear }, 0.25)
        .from('[data-hero-social]', { x: 48, autoAlpha: 0, duration: 0.8, ease: 'power3.out', clearProps: clear }, 0.4);
      const start = () => tl.play();
      window.addEventListener('intro:done', start);
      return () => window.removeEventListener('intro:done', start);
    },
    { scope: root, dependencies: [reduced] }
  );

  const go = (i) => setActive((i + slides.length) % slides.length);
  const slide = slides[active];
  const timed = clinics.filter((c) => c.hours);
  const days = [...new Set(timed.map((c) => c.days).filter(Boolean))].join(' / ');

  return (
    <section ref={root} data-hero className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-[#dceffa] dark:bg-coal" aria-label="Introduction">
      {/* Background slides: poster image + video (cover) */}
      <div className="absolute inset-0 -z-30" aria-hidden="true">
        {slides.map((s, i) => {
          const poster = resolveMedia(s.poster);
          return (
            <div key={i} data-slide className="invisible absolute inset-0 opacity-0">
              {poster && <img src={poster} alt="" className="absolute inset-0 size-full object-cover" style={{ objectPosition: s.posterPosition || 'center' }} fetchPriority={i === 0 ? 'high' : 'low'} loading={i === 0 ? 'eager' : 'lazy'} />}
              {s.video && !failed[i] && (
                <video
                  ref={(el) => (videos.current[i] = el)}
                  src={s.video}
                  poster={poster || undefined}
                  muted
                  playsInline
                  loop
                  disablePictureInPicture
                  preload={i === 0 ? 'auto' : 'metadata'}
                  onError={() => setFailed((f) => ({ ...f, [i]: true }))}
                  className="absolute inset-0 size-full object-cover"
                  style={{ objectPosition: s.posterPosition || 'center' }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Transparent overlay: stronger behind the text, almost nothing on the right. */}
      <div className="absolute inset-0 -z-20 bg-[linear-gradient(90deg,rgba(225,242,250,0.90)_0%,rgba(215,235,248,0.74)_36%,rgba(190,225,240,0.25)_63%,rgba(190,225,240,0.03)_100%)] max-md:bg-[linear-gradient(180deg,rgba(225,242,250,0.82),rgba(220,239,250,0.90))] dark:bg-[linear-gradient(90deg,rgba(10,11,15,0.92)_0%,rgba(10,11,15,0.76)_36%,rgba(10,11,15,0.30)_63%,rgba(10,11,15,0.06)_100%)] dark:max-md:bg-[linear-gradient(180deg,rgba(10,11,15,0.82),rgba(10,11,15,0.90))]" aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 -z-20 h-64 bg-gradient-to-t from-white via-white/80 to-transparent dark:from-coal dark:via-coal/80" aria-hidden="true" />

      <div className="container-x relative flex flex-1 items-center pt-24 pb-8 max-md:pt-20 max-md:pb-4 lg:pt-28">
        {/* Circular portrait, floating top right (centred above the text on phones) */}
        <div data-hero-photo className="absolute top-24 left-1/2 -translate-x-1/2 max-md:top-[5.5rem] md:top-[max(4.75rem,8%)] md:right-[-2.5%] md:left-auto md:translate-x-0">
          <div className="animate-float relative">
            <span className="absolute -inset-12 rounded-full bg-[radial-gradient(rgb(37_99_235/0.45)_1.2px,transparent_1.6px)] bg-[length:11px_11px] [mask-image:radial-gradient(closest-side,black_55%,transparent)]" aria-hidden="true" />
            <span className="animate-glow absolute -inset-3 rounded-full bg-gradient-to-br from-accent-400/50 to-brand-500/50 blur-xl" aria-hidden="true" />
            {PARTICLES.map(([position, dotSize, color, delay]) => (
              <span key={position} className={cn('animate-float absolute rounded-full', position, dotSize, color)} style={{ animationDelay: delay }} aria-hidden="true" />
            ))}
            <span className="relative block size-28 rounded-full bg-gradient-to-br from-accent-500 via-brand-500 to-brand-600 p-[3px] shadow-lift md:size-32 lg:size-[164px]">
              <img
                src={resolveMedia(profile.photo) || media.doctorPortrait}
                alt={profile.name}
                width="164"
                height="164"
                className="size-full rounded-full border-4 border-white bg-white object-cover object-top"
              />
            </span>
          </div>
        </div>

        <div className="w-full max-md:flex max-md:flex-col max-md:items-center max-md:pt-32 max-md:text-center md:w-[64%] lg:w-[50%]">
          {socials.length > 0 && <FollowPanel socials={socials} social={social} className="mt-3 max-md:order-2 md:hidden" />}

          <p data-hero-item className="inline-flex max-w-full items-center gap-2 rounded-full border border-white/70 bg-white/75 px-4 py-2 text-[10.5px] font-semibold tracking-[0.16em] text-brand-700 uppercase shadow-soft backdrop-blur-md max-sm:gap-1.5 max-sm:px-3 max-sm:py-1.5 max-sm:text-[9px] max-sm:tracking-[0.1em] sm:text-[11.5px] dark:border-white/10 dark:bg-surface/70 dark:text-brand-300">
            <span className="size-1.5 shrink-0 rounded-full bg-brand-600" aria-hidden="true" />
            <span>Consultant Orthopaedic &amp; Spine Surgeon</span>
          </p>

          <div data-hero-item>
            <TypedName lead={profile.nameLead || 'Dr. Pushpak'} typed={profile.nameTyped || 'Samal'} className="mt-5 text-[40px] leading-[1.08] max-sm:mt-2.5 max-sm:text-[clamp(26px,8.2vw,34px)] max-sm:whitespace-nowrap font-bold tracking-[-0.025em] sm:text-5xl lg:text-[clamp(48px,4.7vw,66px)] lg:whitespace-nowrap" />
          </div>

          {profile.specializations?.length > 0 && (
            <ul data-hero-item className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm font-medium text-ink max-sm:mt-1.5 max-sm:gap-x-2.5 max-sm:gap-y-0.5 max-sm:text-[10.5px] max-md:justify-center dark:text-slate-100" aria-label="Specialisations">
              {profile.specializations.map((item) => (
                <li key={item} className="inline-flex items-center gap-2">
                  <span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          )}

          {profile.highestQualification && (
            <p data-hero-item className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-ink max-sm:mt-2 max-sm:gap-1.5 max-sm:text-[11.5px] max-sm:[&>svg]:size-3.5 dark:text-white">
              <GraduationCap className="size-[18px] text-accent-600 dark:text-accent-400" aria-hidden="true" />
              {profile.highestQualification}
            </p>
          )}

          {profile.affiliation && (
            <p data-hero-item className="mt-2 flex items-center gap-2 text-sm text-ink max-sm:mt-1 max-sm:gap-1.5 max-sm:text-[11px] max-sm:[&>svg]:size-3.5 dark:text-slate-100">
              <Building2 className="size-[18px] shrink-0 text-brand-600 dark:text-brand-300" aria-hidden="true" />
              {profile.affiliation}
            </p>
          )}

          {profile.intro && (
            <p data-hero-item className="mt-4 max-w-[620px] text-base leading-7 max-sm:mt-2 max-sm:text-[11.5px] max-sm:leading-[1.55] text-ink/90 dark:text-slate-200">
              {profile.intro}
            </p>
          )}

          <div data-hero-item className="mt-6 flex flex-wrap gap-3 max-sm:mt-3 max-sm:grid max-sm:w-full max-sm:grid-cols-2 max-sm:gap-2 max-md:order-1 max-md:justify-center">
            <Button iconLeft={CalendarCheck} onClick={() => openBooking()} className="tracking-wide uppercase max-sm:h-9 max-sm:gap-1 max-sm:px-1.5 max-sm:text-[10.5px] max-sm:tracking-normal max-sm:whitespace-nowrap max-sm:[&>svg]:size-3.5">
              Book Consultation
            </Button>
            <Button to="/contact" variant="secondary" iconLeft={MessageCircle} className="tracking-wide uppercase max-sm:h-9 max-sm:gap-1 max-sm:px-1.5 max-sm:text-[10.5px] max-sm:tracking-normal max-sm:whitespace-nowrap max-sm:[&>svg]:size-3.5">
              Contact Doctor
            </Button>
          </div>

          {timed.length > 0 && (
            <div data-hero-item className="mt-5 flex items-start gap-2.5 text-[13px] max-sm:mt-2.5 max-sm:gap-1.5 max-sm:text-[11px] max-sm:[&>svg]:size-3.5 max-sm:[&_p]:text-[11px] max-md:text-left">
              <Clock3 className="mt-0.5 size-[18px] shrink-0 text-accent-600 dark:text-accent-400" aria-hidden="true" />
              <div>
                <p className="flex flex-wrap gap-x-4 gap-y-0.5 text-ink dark:text-slate-100">
                  <span className="font-bold">OPD</span>
                  {timed.map((c) => (
                    <span key={c._id}>
                      {c.name.replace(/ Super ?Speciality Hospital/i, '')}: <span className="font-semibold whitespace-nowrap">{c.hours}</span>
                    </span>
                  ))}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{days}</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom band: the current slide's service, the slide selector and the follow panel */}
      <div className="container-x relative flex items-end justify-between gap-6 pb-[max(2rem,7vh)] max-md:flex-col max-md:items-center max-md:gap-2 max-md:pb-5 max-md:text-center">
        <div className="flex min-w-0 flex-col gap-3 max-sm:gap-1.5 max-sm:px-9 xl:flex-row xl:items-end xl:gap-10">
          {slide?.topic && (
            <>
              <div key={active} className="animate-fade-up max-w-xl">
                <h2 className="text-2xl max-sm:text-base sm:text-[28px]">{slide.topic}</h2>
                {slide.caption && <p className="mt-1 text-sm leading-6 text-slate-500 max-sm:line-clamp-2 max-sm:text-[11px] max-sm:leading-4 dark:text-slate-400">{slide.caption}</p>}
              </div>
              {slide.linkTo && (
                <Link to={slide.linkTo} className="group inline-flex shrink-0 items-center gap-1.5 pb-1 text-sm font-semibold text-brand-600 max-sm:text-[11.5px] max-md:justify-center dark:text-brand-300">
                  {slide.linkLabel || 'Learn more'}
                  <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              )}
            </>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-4 max-md:items-center md:max-xl:pr-9">
          {slides.length > 1 && (
            <div className="flex items-center gap-1.5" role="group" aria-label="Hero slides">
              {slides.map((item, i) => (
                <button key={i} type="button" onClick={() => go(i)} aria-label={`Slide ${i + 1} of ${slides.length}${item.topic ? `: ${item.topic}` : ''}`} aria-current={i === active} className="py-2">
                  <span className="relative block h-1 w-9 overflow-hidden rounded-full bg-slate-400/40 dark:bg-white/20">
                    {i === active && (
                      <span
                        key={active}
                        className={cn('absolute inset-0 origin-left rounded-full bg-brand-600 dark:bg-brand-400', playing && 'animate-progress')}
                        style={playing ? { animationDuration: `${interval}s`, animationPlayState: inView ? 'running' : 'paused' } : undefined}
                        onAnimationEnd={() => go(active + 1)}
                      />
                    )}
                  </span>
                </button>
              ))}
            </div>
          )}
          {socials.length > 0 && <FollowPanel socials={socials} social={social} className="max-md:hidden" slideIn />}
        </div>
      </div>
    </section>
  );
}

/** Glass "Follow" panel with the doctor's real social accounts. */
function FollowPanel({ socials, social, className, slideIn }) {
  return (
    <div
      {...(slideIn ? { 'data-hero-social': true } : { 'data-hero-item': true })}
      className={cn('flex items-center gap-2.5 rounded-2xl border border-white/80 bg-white/65 py-2 pr-2 pl-4 shadow-soft backdrop-blur-xl dark:border-white/10 dark:bg-surface/65', className)}
    >
      <p className="flex items-center gap-2 border-r border-slate-300/70 pr-3 text-[11px] font-semibold tracking-[0.16em] text-brand-700 uppercase dark:border-white/10 dark:text-brand-300">
        <span className="size-1.5 rounded-full bg-brand-600" aria-hidden="true" />
        Follow
      </p>
      <ul className="flex gap-2">
        {socials.map((id) => (
          <li key={id}>
            <a
              href={social[id]}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={SOCIAL_LABELS[id]}
              title={SOCIAL_LABELS[id]}
              className="grid size-10 place-items-center rounded-full border border-slate-200 bg-white text-brand-600 shadow-soft transition duration-300 hover:scale-110 hover:border-brand-600 hover:bg-brand-600 hover:text-white dark:border-white/10 dark:bg-surface dark:text-brand-300 dark:hover:text-white"
            >
              <SocialIcon id={id} className="size-[18px]" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
