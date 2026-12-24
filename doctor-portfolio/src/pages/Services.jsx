import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import { CardSkeletons, ServiceCard } from '../components/common/Cards';
import SectionHeading from '../components/ui/SectionHeading';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';

export default function Services() {
  const { services, loading } = usePortfolio();
  usePageTitle('Clinical Services', 'Specialty orthopaedic and spine clinics and supportive care services.');
  const groups = [
    { key: 'clinic', eyebrow: 'Clinical expertise', title: 'Specialty clinics' },
    { key: 'care', eyebrow: 'Comprehensive care', title: 'Supportive services' },
  ];

  return (
    <>
      <PageHeader eyebrow="Services" title="Clinical services" description="Specialty clinics for the spine, joints, trauma and sports injuries, with diagnosis, therapy and prevention." crumbs={[{ label: 'Services' }]} />
      {groups.map((g) => {
        const items = services.filter((s) => s.group === g.key);
        if (!loading && !items.length) return null;
        return (
          <section key={g.key} className="section-y odd:bg-white even:bg-slate-50/60">
            <div className="container-x">
              <SectionHeading eyebrow={g.eyebrow} title={g.title} />
              <Reveal className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" selector="[data-reveal]">
                {loading ? <CardSkeletons count={4} className="h-44 w-full" /> : items.map((s, i) => (
                  <div data-reveal key={s.slug} className="flex">
                    <ServiceCard service={s} tone={i} className="w-full" />
                  </div>
                ))}
              </Reveal>
            </div>
          </section>
        );
      })}
    </>
  );
}
