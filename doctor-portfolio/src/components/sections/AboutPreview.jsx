import { ArrowRight, Building2, GraduationCap, Stethoscope } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { aboutPhoto } from '../../config/media';
import Reveal from '../common/Reveal';
import Button from '../ui/Button';

/** "About the doctor" on the homepage: introduction on the left, portrait on the right. Full profile is on /about. */
export default function AboutPreview() {
  const { profile, services, settings, loading } = usePortfolio();
  const seafarers = services.some((s) => s.slug === 'dg-shipping');
  const hospitals = (settings?.career || []).filter((c) => c.current).map((c) => c.place.split(',')[0]);
  const facts = [
    { icon: Stethoscope, label: 'Specialisation', value: profile.title, tone: 'tone-blue' },
    { icon: GraduationCap, label: 'Qualifications', value: profile.degrees?.join(', '), tone: 'tone-green' },
    { icon: Building2, label: 'Hospital affiliations', value: hospitals.length ? hospitals.join(' · ') : profile.affiliation, tone: 'tone-purple' },
  ].filter((f) => f.value);

  return (
    <section className="section-y bg-[linear-gradient(160deg,#f3f8fd,#eaf3fc)] dark:bg-none dark:bg-white/[0.02]" aria-labelledby="about-preview-title">
      <Reveal className="container-x grid items-center gap-10 max-sm:gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,36%)] lg:gap-16" selector="[data-reveal]">
        <div>
          <p data-reveal className="eyebrow">
            <span className="h-px w-6 bg-brand-600" aria-hidden="true" />
            About the doctor
          </p>
          <h2 id="about-preview-title" data-reveal className="mt-2 text-2xl sm:text-[28px] lg:text-[34px]">
            Orthopaedic &amp; spine care, led by your surgeon
          </h2>
          {loading && !profile.summary ? (
            <span className="mt-4 block h-24 animate-pulse rounded-lg bg-slate-100 dark:bg-white/5" aria-hidden="true" />
          ) : (
            <>
              <p data-reveal className="mt-4 text-[15px] leading-7 max-sm:mt-2.5 max-sm:text-[12.5px] max-sm:leading-5 lg:text-base">
                {profile.summary || profile.intro}
              </p>
              <p data-reveal className="mt-3 text-[15px] leading-7 max-sm:mt-2 max-sm:text-[12.5px] max-sm:leading-5 lg:text-base">
                Care is patient-centred and surgeon-led: a thorough orthopaedic consultation, a clear explanation of the options and treatment that ranges from physiotherapy to minimally invasive surgery, including the
                management of trauma and fractures.
                {seafarers && ' Orthopaedic care for seafarers and maritime personnel is offered through the DG Shipping service.'}
              </p>
            </>
          )}
          {facts.length > 0 && (
            <ul data-reveal className="mt-6 grid gap-3 max-sm:mt-4 max-sm:gap-2 sm:grid-cols-3">
              {facts.map((f) => (
                <li key={f.label} className={`group card card-hover rounded-xl p-4 max-sm:grid max-sm:grid-cols-[auto_1fr] max-sm:items-center max-sm:gap-x-3 max-sm:p-3 max-sm:[&>svg]:row-span-2 max-sm:[&>p]:mt-0 ${f.tone}`}>
                  <f.icon className="tone-text size-5 transition-transform group-hover:-rotate-6" aria-hidden="true" />
                  <p className="mt-2 text-[10.5px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">{f.label}</p>
                  <p className="mt-0.5 text-[13.5px] leading-snug font-semibold text-ink dark:text-white">{f.value}</p>
                </li>
              ))}
            </ul>
          )}
          <div data-reveal className="mt-6">
            <Button to="/about" variant="secondary" icon={ArrowRight}>
              View Full Profile
            </Button>
          </div>
        </div>

        <div data-reveal className="mx-auto w-full max-w-[440px] max-md:order-first max-md:max-w-[320px] max-sm:max-w-[190px]">
          <div className="group rounded-2xl hover:animate-float">
            <div className="card overflow-hidden p-2 transition-shadow duration-500 group-hover:shadow-[0_30px_60px_-25px_rgb(37_99_235/0.55)]">
              <img src={aboutPhoto(profile.photo)} alt={profile.name} width="640" height="640" loading="lazy" className="aspect-square w-full rounded-xl object-cover object-top" />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
