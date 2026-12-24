import { Link, NavLink, useParams } from 'react-router-dom';
import { ArrowRight, CalendarCheck, ChevronDown, CircleCheck, FileText } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import RichText from '../components/common/RichText';
import { BlogCard, CardImage, IconBadge } from '../components/common/Cards';
import { PageError, PageLoading } from '../components/common/LoadState';
import { useBooking } from '../components/common/BookingModal';
import Button from '../components/ui/Button';
import SectionHeading from '../components/ui/SectionHeading';
import { sizedMedia } from '../config/media';
import { getEducationCategory } from '../services/portfolioService';
import { usePortfolio } from '../context/PortfolioContext';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import NotFound from './NotFound';

function Points({ title, items, tone }) {
  if (!items?.length) return null;
  return (
    <section data-reveal className="group card card-hover p-5">
      <h2 className="text-lg">{title}</h2>
      <ul className="mt-3 space-y-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-[13.5px]">
            <CircleCheck className={`mt-0.5 size-4 shrink-0 ${tone}`} aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function EducationCategory() {
  const { slug } = useParams();
  const { openBooking } = useBooking();
  const { data, loading, error, reload } = useApi(() => getEducationCategory(slug), [slug]);
  const c = data?.item;
  const { education } = usePortfolio();
  usePageTitle(c ? `${c.name} – Patient Education` : 'Patient Education', c?.summary);

  if (loading && !c) return <PageLoading />;
  if (error) return /not found/i.test(error) ? <NotFound /> : <PageError message={error} onRetry={reload} />;
  if (!c) return null;

  return (
    <>
      <PageHeader eyebrow="Patient education" title={c.name} description={c.summary} crumbs={[{ label: 'Patient Education', to: '/patient-education' }, { label: c.name }]} />

      {education.length > 1 && (
        <nav aria-label="Medical topics" className="container-x pt-6">
          <ul className="scrollbar-none flex gap-2 overflow-x-auto pb-1">
            {education.map((t) => (
              <li key={t.slug} className="shrink-0">
                <NavLink
                  to={`/patient-education/${t.slug}`}
                  className={({ isActive }) =>
                    `block rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition ${
                      isActive ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 dark:border-white/10 bg-white dark:bg-surface text-slate-600 dark:text-slate-300 hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-300'
                    }`
                  }
                >
                  {t.name}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <Reveal key={c.slug} className="container-x section-y grid gap-5 lg:grid-cols-[1.6fr_1fr]" selector="[data-reveal]">
        <div className="space-y-5">
          {c.intro && (
            <section data-reveal className="card p-5">
              <div className="flex items-center gap-3">
                <IconBadge name={c.icon} />
                <h2 className="text-lg">Introduction</h2>
              </div>
              <RichText source={c.intro} className="mt-3" />
            </section>
          )}
          <div className="grid gap-5 md:grid-cols-2">
            <Points title="Conditions" items={c.conditions} tone="text-brand-600" />
            <Points title="Symptoms" items={c.symptoms} tone="text-amber-500" />
          </div>
          <Points title="Treatments" items={c.treatments} tone="text-accent-600" />

          {c.faqs?.length > 0 && (
            <section data-reveal className="card p-5">
              <h2 className="text-lg">Frequently asked questions</h2>
              <div className="mt-3 space-y-2">
                {c.faqs.map((f) => (
                  <details key={f.question} className="group/faq rounded-xl border border-slate-200 dark:border-white/10 px-4 py-3 transition-colors open:border-brand-300 hover:border-brand-300">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[14.5px] font-semibold text-ink dark:text-white [&::-webkit-details-marker]:hidden">
                      {f.question}
                      <ChevronDown className="size-4 shrink-0 text-slate-400 transition-transform group-open/faq:rotate-180" aria-hidden="true" />
                    </summary>
                    <p className="mt-2 text-[13.5px] leading-relaxed whitespace-pre-line">{f.answer}</p>
                  </details>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-5">
          {c.image && (
            <div data-reveal className="card overflow-hidden p-2">
              <CardImage src={c.image} width={720} ratio="aspect-[4/3]" alt={c.name} className="rounded-xl" />
            </div>
          )}
          {c.images?.length > 0 && (
            <div data-reveal className="grid grid-cols-2 gap-2">
              {c.images.map((img) => (
                <img key={img} src={sizedMedia(img, 400)} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-cover" />
              ))}
            </div>
          )}
          {data.articles?.length > 0 && (
            <section data-reveal className="card p-5">
              <h2 className="text-lg">Articles</h2>
              <ul className="mt-3 space-y-2">
                {data.articles.map((a) => (
                  <li key={a.slug}>
                    <Link to={`/patient-education/article/${a.slug}`} className="group flex items-start gap-2.5 rounded-xl p-2 transition hover:bg-brand-50 dark:hover:bg-white/5">
                      <FileText className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
                      <span>
                        <span className="block text-[14px] font-semibold text-ink dark:text-white group-hover:text-brand-700">{a.title}</span>
                        {a.summary && <span className="line-clamp-2 text-[12.5px] text-slate-500 dark:text-slate-400">{a.summary}</span>}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <div data-reveal className="rounded-2xl bg-brand-700 p-5 text-white shadow-lift">
            <h2 className="text-lg text-white">Talk to the doctor</h2>
            <p className="mt-1 text-sm text-brand-100">Every condition is different. Book a consultation for advice on your situation.</p>
            <Button variant="accent" size="sm" iconLeft={CalendarCheck} className="mt-4" onClick={() => openBooking()}>
              Book Appointment
            </Button>
          </div>
        </aside>
      </Reveal>

      {data.blogs?.length > 0 && (
        <section className="section-y border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="container-x">
            <SectionHeading
              eyebrow="Related reading"
              title={`Blogs about ${c.name.toLowerCase()}`}
              action={
                <Button to={`/blogs?category=${c.slug}`} variant="secondary" size="sm" icon={ArrowRight}>
                  More
                </Button>
              }
            />
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {data.blogs.map((b) => (
                <BlogCard key={b._id} post={b} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
