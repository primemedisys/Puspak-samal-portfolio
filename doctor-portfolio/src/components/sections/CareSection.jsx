import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { CardImage, IconBadge } from '../common/Cards';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { toneAt } from '../../config/tones';
import { cn } from '../../utils/cn';

/** "Comprehensive care" – supportive services: five equal cards in one row on wide screens. */
export default function CareSection() {
  const { services } = usePortfolio();
  const care = services.filter((s) => s.group === 'care');
  if (!care.length) return null;

  return (
    <section className="section-y bg-slate-50/70 dark:bg-white/[0.02]" aria-labelledby="care-title">
      <div className="container-x">
        <SectionHeading id="care-title" eyebrow="Comprehensive care" title="Care beyond" highlight="surgery" description="Diagnosis, therapy and prevention under one roof." />
        <Reveal className="mt-7 grid gap-4 max-sm:mt-4 max-sm:grid-cols-2 max-sm:gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5" selector="[data-reveal]">
          {care.map((s, i) => (
            <div key={s.slug} data-reveal className="flex max-sm:last:odd:col-span-2 max-sm:last:odd:[&>a>div:first-child]:aspect-[21/9]">
              <Link
                to={`/services/${s.slug}`}
                className={cn(
                  'group card card-hover flex w-full flex-col overflow-hidden rounded-lg hover:translate-y-1.5 hover:shadow-[0_22px_40px_-18px_rgb(var(--tone)/0.65),0_0_22px_-4px_rgb(var(--tone)/0.35)] motion-reduce:hover:translate-y-0',
                  toneAt(i)
                )}
              >
                <CardImage src={s.image} width={480} ratio="aspect-[4/3]" />
                <div className="flex flex-1 flex-col p-4 max-sm:p-2.5">
                  <IconBadge name={s.icon} className="size-9 rounded-lg max-sm:hidden [&>svg]:size-[18px]" />
                  <h3 className="mt-3 text-[15.5px] leading-snug max-sm:mt-0 max-sm:text-[12.5px]">{s.title}</h3>
                  {s.summary && <p className="mt-1.5 line-clamp-4 text-[13px] leading-relaxed text-slate-500 max-sm:line-clamp-2 max-sm:text-[11px] max-sm:leading-4 dark:text-slate-400">{s.summary}</p>}
                  <span className="tone-text mt-auto inline-flex items-center gap-1 pt-3 text-[13px] font-semibold max-sm:pt-1.5 max-sm:text-[11px]">
                    Learn more <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
