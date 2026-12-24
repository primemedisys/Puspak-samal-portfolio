import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import { CardImage, CardSkeletons, IconBadge } from '../components/common/Cards';
import VideosSection from '../components/sections/VideosSection';
import { toneAt } from '../config/tones';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';

export default function PatientEducation() {
  const { education, loading } = usePortfolio();
  usePageTitle('Patient Education', 'Plain-language information on spine, knee, hip, trauma, arthroscopy and osteoporosis conditions and treatments.');

  return (
    <>
      <PageHeader eyebrow="Patient education" title="Understand your condition" description="Choose a topic to read about common conditions, symptoms, treatments and frequently asked questions." crumbs={[{ label: 'Patient Education' }]} />
      <section className="section-y">
        <Reveal className="container-x grid gap-3 sm:grid-cols-2 lg:grid-cols-3" selector="[data-reveal]">
          {loading && !education.length ? (
            <CardSkeletons count={6} className="h-56 w-full" />
          ) : (
            education.map((c, i) => (
              <Link data-reveal key={c.slug} to={`/patient-education/${c.slug}`} className={`group card card-hover flex flex-col overflow-hidden ${toneAt(i)}`}>
                {c.image && <CardImage src={c.image} width={560} ratio="aspect-[16/7]" />}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center gap-3">
                    <IconBadge name={c.icon} />
                    <h2 className="text-lg">{c.name}</h2>
                  </div>
                  {c.summary && <p className="mt-2 text-[13.5px] leading-relaxed text-slate-500 dark:text-slate-400">{c.summary}</p>}
                  <span className="mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-semibold tone-text">
                    Read more <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))
          )}
        </Reveal>
        {!loading && !education.length && <p className="container-x text-sm text-slate-500 dark:text-slate-400">Patient education topics will appear here soon.</p>}
      </section>
      <VideosSection />
    </>
  );
}
