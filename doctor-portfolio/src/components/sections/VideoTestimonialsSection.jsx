import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Play } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { resolveMedia, youtubeIdFrom, youtubeThumb } from '../../config/media';
import SectionHeading from '../ui/SectionHeading';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import { cn } from '../../utils/cn';

/**
 * Patient video testimonials (managed in the dashboard). One card in focus in the centre, its neighbours
 * partly visible and softened. Playback rules:
 *  - only the centre video ever plays; changing slides pauses the previous one
 *  - it starts muted, only while the section is on screen (and only if the browser allows autoplay);
 *    sound is left to the visitor (native controls)
 *  - leaving the section pauses it; YouTube players are removed so they stop completely
 */
export default function VideoTestimonialsSection() {
  const { videos } = usePortfolio();
  const reduced = usePrefersReducedMotion();
  const sectionRef = useRef(null);
  const players = useRef([]);
  const [active, setActive] = useState(0);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    if (!sectionRef.current) return undefined;
    const io = new IntersectionObserver(([e]) => setInView(e.intersectionRatio >= 0.45), { threshold: [0, 0.45, 0.8] });
    io.observe(sectionRef.current);
    return () => io.disconnect();
  }, [videos.length]);

  useEffect(() => {
    players.current.forEach((v, i) => {
      if (!v) return;
      if (i === active && inView && !reduced) v.play().catch(() => {});
      else v.pause();
    });
  }, [active, inView, reduced, videos.length]);

  if (!videos.length) return null;
  const count = videos.length;
  const go = (i) => setActive((i + count) % count);
  const current = videos[active];

  const onKey = (e) => {
    if (e.key === 'ArrowRight') go(active + 1);
    if (e.key === 'ArrowLeft') go(active - 1);
  };

  return (
    <section ref={sectionRef} id="video-testimonials" className="section-y overflow-hidden bg-slate-50/70 dark:bg-white/[0.02]" aria-labelledby="video-testimonials-title">
      <div className="container-x">
        <SectionHeading
          id="video-testimonials-title"
          align="center"
          eyebrow="Patient stories"
          title="Video"
          highlight="testimonials"
          description="Patients sharing their recovery, published with their consent."
        />

        <div className="relative mx-auto mt-8 aspect-video w-[min(88vw,620px)]" role="region" aria-roledescription="carousel" aria-label="Video testimonials" tabIndex={0} onKeyDown={onKey}>
          {videos.map((v, i) => {
            let offset = i - active;
            if (offset > count / 2) offset -= count;
            if (offset < -count / 2) offset += count;
            const isActive = offset === 0;
            const hidden = Math.abs(offset) > 1;
            const yt = youtubeIdFrom(v.videoUrl);
            const poster = resolveMedia(v.thumbnail) || (yt ? youtubeThumb(yt) : null);
            return (
              <div
                key={v._id}
                className={cn(
                  'absolute inset-0 overflow-hidden rounded-2xl border bg-slate-900 shadow-lift transition-[transform,opacity,filter] duration-500 ease-out',
                  isActive ? 'z-20 border-brand-400 shadow-[0_24px_60px_-20px_rgb(51_115_242/0.55)]' : 'z-10 cursor-pointer border-white/40',
                  hidden && 'pointer-events-none'
                )}
                style={{
                  transform: `translateX(${offset * 64}%) scale(${isActive ? 1 : 0.8})`,
                  opacity: hidden ? 0 : isActive ? 1 : 0.55,
                  filter: isActive ? 'none' : 'blur(3px) saturate(0.7)',
                }}
                aria-hidden={!isActive}
                onClick={isActive ? undefined : () => go(i)}
              >
                {yt ? (
                  isActive && inView ? (
                    <iframe
                      className="size-full"
                      src={`https://www.youtube-nocookie.com/embed/${yt}?autoplay=${reduced ? 0 : 1}&mute=1&playsinline=1&rel=0`}
                      title={v.title}
                      allow="autoplay; encrypted-media; picture-in-picture"
                      allowFullScreen
                    />
                  ) : (
                    <>
                      {poster && <img src={poster} alt="" loading="lazy" className="size-full object-cover" />}
                      <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
                        <span className="grid size-12 place-items-center rounded-full bg-white/90 text-brand-700 dark:text-brand-300 shadow-lg">
                          <Play className="ml-0.5 size-5 fill-current" />
                        </span>
                      </span>
                    </>
                  )
                ) : (
                  <video
                    ref={(el) => (players.current[i] = el)}
                    src={Math.abs(offset) <= 1 ? v.videoUrl : undefined}
                    poster={poster || undefined}
                    muted
                    playsInline
                    preload={isActive ? 'metadata' : 'none'}
                    controls={isActive}
                    tabIndex={isActive ? 0 : -1}
                    onEnded={() => count > 1 && go(active + 1)}
                    className="size-full bg-black object-contain"
                  >
                    <track kind="captions" />
                  </video>
                )}
              </div>
            );
          })}

          {count > 1 && (
            <>
              <button type="button" onClick={() => go(active - 1)} aria-label="Previous video" className="glass absolute top-1/2 -left-3 z-30 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink dark:text-white shadow-lift hover:text-brand-700 dark:hover:text-brand-300 sm:-left-14">
                <ChevronLeft className="size-5" />
              </button>
              <button type="button" onClick={() => go(active + 1)} aria-label="Next video" className="glass absolute top-1/2 -right-3 z-30 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink dark:text-white shadow-lift hover:text-brand-700 dark:hover:text-brand-300 sm:-right-14">
                <ChevronRight className="size-5" />
              </button>
            </>
          )}
        </div>

        <div className="mx-auto mt-5 max-w-xl text-center" aria-live="polite">
          <p className="font-semibold text-ink dark:text-white">{current.title}</p>
          {current.patientLabel && <p className="text-xs font-medium text-accent-700 dark:text-accent-300">{current.patientLabel}</p>}
          {current.description && <p className="mt-1 text-[13.5px] text-slate-500 dark:text-slate-400">{current.description}</p>}
          {count > 1 && (
            <div className="mt-3 flex justify-center gap-1.5">
              {videos.map((v, i) => (
                <button
                  key={v._id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Video ${i + 1} of ${count}: ${v.title}`}
                  aria-current={i === active}
                  className={cn('h-1.5 rounded-full transition-all', i === active ? 'w-6 bg-brand-600' : 'w-1.5 bg-slate-300 hover:bg-slate-400')}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
