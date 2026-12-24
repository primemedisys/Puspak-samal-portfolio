import { useParams } from 'react-router-dom';
import { CalendarCheck, CircleCheck, ExternalLink, Phone, Sparkles } from 'lucide-react';
import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import Rail from '../components/common/Rail';
import { CardImage, IconBadge, ServiceCard } from '../components/common/Cards';
import { PageError, PageLoading } from '../components/common/LoadState';
import { useBooking } from '../components/common/BookingModal';
import Button from '../components/ui/Button';
import SectionHeading from '../components/ui/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';
import { getService } from '../services/portfolioService';
import useApi from '../hooks/useApi';
import usePageTitle from '../hooks/usePageTitle';
import { displayPhone, telHref } from '../utils/contact';
import NotFound from './NotFound';

function ListCard({ title, items, tone = 'brand' }) {
  if (!items?.length) return null;
  return (
    <section data-reveal className="group card card-hover p-5">
      <h2 className="text-lg">{title}</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((t) => (
          <li key={t} className="flex gap-2 text-[13.5px]">
            <CircleCheck className={`mt-0.5 size-4 shrink-0 ${tone === 'accent' ? 'text-accent-600' : 'text-brand-600'}`} aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function ServiceDetail() {
  const { slug } = useParams();
  const { openBooking } = useBooking();
  const { contact } = usePortfolio();
  const { data, loading, error, reload } = useApi(() => getService(slug), [slug]);
  const s = data?.item;
  usePageTitle(s?.title, s?.summary);

  if (loading && !s) return <PageLoading />;
  if (error) return /not found/i.test(error) ? <NotFound /> : <PageError message={error} onRetry={reload} />;
  if (!s) return null;
  const phone = contact.phones?.[0];

  return (
    <>
      <PageHeader eyebrow={s.group === 'care' ? 'Comprehensive care' : 'Clinical expertise'} title={s.title} description={s.summary} crumbs={[{ label: 'Services', to: '/services' }, { label: s.title }]}>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button iconLeft={CalendarCheck} onClick={() => openBooking()}>
            Book Appointment
          </Button>
          {s.externalUrl && (
            <Button href={s.externalUrl} variant="secondary" iconLeft={ExternalLink}>
              More information
            </Button>
          )}
        </div>
      </PageHeader>

      <Reveal className="container-x section-y grid gap-5 lg:grid-cols-[1.6fr_1fr]" selector="[data-reveal]">
        <div className="space-y-5">
          {s.description && (
            <section data-reveal className="card p-5">
              <div className="flex items-center gap-3">
                <IconBadge name={s.icon} />
                <h2 className="text-lg">Overview</h2>
              </div>
              <p className="mt-3 text-[15px] leading-relaxed whitespace-pre-line">{s.description}</p>
            </section>
          )}
          <ListCard title="Conditions treated" items={s.conditions} />
          <ListCard title={s.group === 'care' ? 'What we offer' : 'Treatments offered'} items={s.treatments} tone="accent" />
          <ListCard title="Benefits" items={s.benefits} />
        </div>
        <aside className="space-y-5">
          {s.image && (
            <div data-reveal className="card overflow-hidden p-2">
              <CardImage src={s.image} width={720} ratio="aspect-[4/3]" alt={s.title} className="rounded-xl" />
            </div>
          )}
          <div data-reveal className="rounded-2xl bg-brand-700 p-5 text-white shadow-lift">
            <Sparkles className="size-6 text-accent-300" aria-hidden="true" />
            <h2 className="mt-2 text-lg text-white">Need advice on {s.title.toLowerCase()}?</h2>
            <p className="mt-1 text-sm text-brand-100">Send an appointment request – the clinic will confirm a time with you.</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="accent" size="sm" iconLeft={CalendarCheck} onClick={() => openBooking()}>
                Book Appointment
              </Button>
              {phone && (
                <Button variant="light" size="sm" iconLeft={Phone} href={telHref(phone.tel)}>
                  {phone.display || displayPhone(phone.tel)}
                </Button>
              )}
            </div>
          </div>
          <p data-reveal className="text-xs text-slate-500 dark:text-slate-400">This page is general information and does not replace a consultation. Treatment depends on each patient’s condition.</p>
        </aside>
      </Reveal>

      {data.related?.length > 0 && (
        <section className="section-y border-t border-slate-100 dark:border-white/10 bg-slate-50/50 dark:bg-white/[0.02]">
          <div className="container-x">
            <SectionHeading eyebrow="Related" title="Other services" />
            <Rail label="Related services" className="mt-6">
              {data.related.map((r, i) => (
                <ServiceCard key={r.slug} service={r} tone={i} className="w-64" />
              ))}
            </Rail>
          </div>
        </section>
      )}
    </>
  );
}
