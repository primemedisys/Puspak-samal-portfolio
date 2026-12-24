import { useState } from 'react';
import { ArrowUpRight, BookOpen, Briefcase, CalendarCheck, CircleCheck, HeartHandshake, MapPin, Quote, Stethoscope, Trophy } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import Rail from '../components/common/Rail';
import Timeline from '../components/common/Timeline';
import { toneAt } from '../config/tones';
import Modal from '../components/common/Modal';
import { CardImage } from '../components/common/Cards';
import { useBooking } from '../components/common/BookingModal';
import SectionHeading from '../components/ui/SectionHeading';
import Button from '../components/ui/Button';
import { usePortfolio } from '../context/PortfolioContext';
import { aboutPhoto, media, resolveMedia, sizedMedia } from '../config/media';
import usePageTitle from '../hooks/usePageTitle';
import { cn } from '../utils/cn';

export default function About() {
  const { profile, settings, awards, publications, loading } = usePortfolio();
  const { openBooking } = useBooking();
  const [detail, setDetail] = useState(null);
  const [preview, setPreview] = useState(null);
  usePageTitle('About', profile.summary);

  // One timeline for degrees and training, newest first.
  const journey = [...(settings?.education || [])].sort((a, b) => String(b.year).localeCompare(String(a.year)));
  const degrees = journey.filter((e) => e.type !== 'training');
  const highest = (degrees.find((e) => profile.highestQualification?.includes(e.title)) || degrees[0])?.title;
  const career = settings?.career || [];

  return (
    <>
      <PageHeader eyebrow="About the doctor" title={profile.name} description={profile.designation} crumbs={[{ label: 'About' }]} />

      {/* 1. Introduction */}
      <section className="section-y">
        <Reveal className="container-x grid gap-8 md:grid-cols-[260px_1fr] lg:gap-12" selector="[data-reveal]">
          <div data-reveal className="mx-auto w-full max-w-[260px]">
            <div className="group card card-hover overflow-hidden p-2">
              <img src={aboutPhoto(profile.photo)} alt={profile.name} width="260" height="260" className="aspect-square w-full rounded-xl object-cover object-top" />
            </div>
            {profile.experience && (
              <p className="mt-3 rounded-xl bg-brand-600 px-4 py-2.5 text-center text-sm font-semibold text-white shadow-soft">{profile.experience} of clinical experience</p>
            )}
          </div>
          <div>
            <h2 data-reveal className="text-2xl">A brief history</h2>
            <div data-reveal className="mt-3 space-y-3 text-[15px] leading-relaxed">
              {loading && !profile.biography ? <span className="block h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-white/5" /> : (profile.biography || []).map((p) => <p key={p.slice(0, 40)}>{p}</p>)}
            </div>
            {profile.specializations?.length > 0 && (
              <ul data-reveal className="mt-4 flex flex-wrap gap-2" aria-label="Specialisations">
                {profile.specializations.map((s) => (
                  <li key={s} className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 dark:bg-brand-500/15 px-3 py-1 text-xs font-medium text-brand-800 dark:text-brand-200">
                    <Stethoscope className="size-3.5" aria-hidden="true" /> {s}
                  </li>
                ))}
              </ul>
            )}
            {career.length > 0 && (
              <ul data-reveal className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {career.map((c) => (
                  <li key={`${c.role}-${c.place}`} className="group card card-hover flex gap-3 p-3">
                    <Briefcase className={cn('mt-0.5 size-4 shrink-0', c.current ? 'text-accent-600' : 'text-slate-400')} aria-hidden="true" />
                    <span className="text-[13px] leading-snug">
                      <span className="block font-semibold text-ink dark:text-white">{c.role}</span>
                      <span className="text-slate-500 dark:text-slate-400">{c.place}</span>
                      {c.current && <span className="ml-1.5 rounded-full bg-accent-50 dark:bg-accent-500/15 px-1.5 py-px text-[10.5px] font-semibold text-accent-700 dark:text-accent-300">Current</span>}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div data-reveal className="mt-5 flex flex-wrap gap-2">
              <Button iconLeft={CalendarCheck} onClick={() => openBooking()}>
                Book Consultation
              </Button>
              <Button to="/contact" variant="secondary">
                Contact
              </Button>
            </div>
          </div>
        </Reveal>
      </section>

      {/* 2. Practice focus */}
      {settings?.practiceFocus?.length > 0 && (
        <section className="section-y bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="container-x">
            <SectionHeading eyebrow="Practice focus" title="Areas of" highlight="clinical focus" />
            <Reveal className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5" selector="[data-reveal]">
              {settings.practiceFocus.map((f, i) => (
                <article data-reveal key={f.title} className={`group card card-hover p-4 ${toneAt(i)}`}>
                  <CircleCheck className="tone-text size-5 transition-transform group-hover:scale-110" aria-hidden="true" />
                  <h3 className="mt-2 text-[15px]">{f.title}</h3>
                  {f.text && <p className="mt-1 text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">{f.text}</p>}
                </article>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* 3 & 4. Academic excellence + professional training: one newest-first timeline */}
      {journey.length > 0 && (
        <section className="section-y">
          <div className="container-x max-w-3xl">
            <SectionHeading align="center" eyebrow="Academic excellence" title="Education &" highlight="training" description="Newest first. Select an item for details." />
            <div className="mt-8">
              <Timeline items={journey} highlight={highest} onOpen={setDetail} />
            </div>
          </div>
        </section>
      )}

      {/* 5. Philosophy */}
      {(settings?.philosophy?.text || settings?.philosophy?.values?.length > 0) && (
        <section className="section-y bg-slate-50/70 dark:bg-white/[0.02]">
          <Reveal className="container-x max-w-3xl" selector="[data-reveal]">
            <figure data-reveal className="text-center">
              <Quote className="mx-auto size-8 text-accent-400" aria-hidden="true" />
              <blockquote className="mt-3 text-xl leading-snug font-medium text-ink dark:text-white sm:text-2xl dark:text-white">{settings.philosophy.text}</blockquote>
              <figcaption className="mt-3 text-sm font-semibold text-brand-700 dark:text-brand-300">— {profile.name}</figcaption>
              {profile.motto && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{profile.motto}</p>}
            </figure>
            {settings.philosophy.values?.length > 0 && (
              <ul className="mt-6 grid gap-2.5">
                {settings.philosophy.values.map((v, i) => (
                  <li data-reveal key={v} className={toneAt(i)}>
                    <span className="card card-hover flex items-center gap-3 rounded-xl p-3.5">
                      <span className="tone-chip grid size-8 shrink-0 place-items-center rounded-lg">
                        <HeartHandshake className="size-4" aria-hidden="true" />
                      </span>
                      <span className="text-[14px] font-medium text-ink dark:text-white">{v}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Reveal>
        </section>
      )}

      {/* 6. Why choose */}
      {settings?.whyChoose?.length > 0 && (
        <section className="section-y">
          <div className="container-x">
            <SectionHeading eyebrow="Why choose" title={`Why patients choose ${profile.nameLead ? `${profile.nameLead} ${profile.nameTyped}` : 'the doctor'}`} />
            <Reveal className="mt-6 grid gap-3 md:grid-cols-3" selector="[data-reveal]">
              {settings.whyChoose.map((w, i) => (
                <article data-reveal key={w.title} className={`group card card-hover relative overflow-hidden p-5 ${toneAt(i)}`}>
                  <span className="absolute top-3 right-4 tone-text text-3xl font-bold opacity-20 transition-opacity group-hover:opacity-50">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="max-w-[85%] text-[16px]">{w.title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">{w.text}</p>
                </article>
              ))}
            </Reveal>
          </div>
        </section>
      )}

      {/* 7. Awards */}
      {awards.length > 0 && (
        <section id="awards" className="section-y bg-slate-50/70 dark:bg-white/[0.02]">
          <div className="container-x">
            <SectionHeading eyebrow="Awards & recognition" title="Honours and" highlight="recognition" description="Select an image to enlarge it." />
            <Reveal className="mt-6">
              <Rail label="Awards" autoScroll speed={26}>
                {awards.map((a) => (
                  <button key={a._id} type="button" onClick={() => setPreview(a)} className="tone-orange group card card-hover w-60 overflow-hidden text-left">
                    <CardImage src={a.image} width={480} ratio="aspect-[4/3]" alt={a.title} />
                    <span className="block p-3.5">
                      <span className="flex items-start gap-2">
                        <Trophy className="mt-0.5 size-4 shrink-0 text-amber-500" aria-hidden="true" />
                        <span className="text-[14px] leading-snug font-semibold text-ink dark:text-white">{a.title}</span>
                      </span>
                      {(a.presentedBy || a.year) && <span className="mt-1 block text-[12px] text-slate-500 dark:text-slate-400">{[a.presentedBy, a.year].filter(Boolean).join(' · ')}</span>}
                    </span>
                  </button>
                ))}
              </Rail>
            </Reveal>
          </div>
        </section>
      )}

      {/* 8. Publications */}
      {publications.length > 0 && (
        <section id="publications" className="section-y">
          <div className="container-x">
            <SectionHeading eyebrow="Research" title="Publications &" highlight="research" />
            <Reveal className="mt-6">
              <Rail label="Publications">
                {publications.map((p) => (
                  <article key={p._id} className="group card card-hover flex w-64 flex-col overflow-hidden">
                    <CardImage src={p.cover} width={480} ratio="aspect-[4/3]" alt="" />
                    <div className="flex flex-1 flex-col p-3.5">
                      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                        <BookOpen className="size-3.5 text-brand-600" aria-hidden="true" />
                        {[p.journal, p.year].filter(Boolean).join(' · ') || 'Publication'}
                      </span>
                      <h3 className="mt-1.5 line-clamp-3 text-[14px] leading-snug">{p.title}</h3>
                      {p.url && (
                        <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex items-center gap-1 pt-3 text-[12.5px] font-semibold text-brand-700 dark:text-brand-300 hover:underline">
                          View publication <ArrowUpRight className="size-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </Rail>
            </Reveal>
          </div>
        </section>
      )}

      <Modal open={Boolean(detail)} onClose={() => setDetail(null)} title={detail?.title || ''} description={detail?.year} size="sm">
        {detail && (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">Institution</dt>
              <dd className="mt-0.5 font-medium text-ink dark:text-white">{detail.institution}</dd>
            </div>
            {detail.location && (
              <div>
                <dt className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">Location</dt>
                <dd className="mt-0.5 inline-flex items-center gap-1.5 text-ink dark:text-white">
                  <MapPin className="size-4 text-accent-600" aria-hidden="true" /> {detail.location}
                </dd>
              </div>
            )}
            {detail.year && (
              <div>
                <dt className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase">Year</dt>
                <dd className="mt-0.5 text-ink dark:text-white">{detail.year}</dd>
              </div>
            )}
            {detail.details && <p className="border-t border-slate-100 dark:border-white/10 pt-3 leading-relaxed whitespace-pre-line text-slate-600 dark:text-slate-300">{detail.details}</p>}
          </dl>
        )}
      </Modal>

      <Modal open={Boolean(preview)} onClose={() => setPreview(null)} title={preview?.title || ''} description={[preview?.presentedBy, preview?.year].filter(Boolean).join(' · ')} size="lg">
        {preview && (
          <>
            {sizedMedia(preview.image, 1400) && <img src={sizedMedia(preview.image, 1400)} alt={preview.title} className="mx-auto max-h-[70dvh] w-auto rounded-xl object-contain" />}
            {preview.description && <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{preview.description}</p>}
          </>
        )}
      </Modal>
    </>
  );
}
