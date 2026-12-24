import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import Rail from '../common/Rail';
import Reveal from '../common/Reveal';
import { CardSkeletons, ServiceCard } from '../common/Cards';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';

/** Horizontal row of specialty clinics; each card opens its detail page. */
export default function ExpertiseSection() {
  const { services, loading } = usePortfolio();
  const clinics = services.filter((s) => s.group === 'clinic');
  if (!loading && !clinics.length) return null;

  return (
    <section id="expertise" className="section-y" aria-labelledby="expertise-title">
      <div className="container-x">
        <SectionHeading
          id="expertise-title"
          eyebrow="Clinical expertise"
          title="Specialised orthopaedic &"
          highlight="spine clinics"
          description="Focused clinics for spine, joints, trauma and sports injuries."
          action={
            <Button to="/services" variant="secondary" size="sm" icon={ArrowRight}>
              All services
            </Button>
          }
        />
        <Reveal className="mt-6">
          <Rail label="Clinical expertise" autoScroll>
            {loading ? <CardSkeletons count={5} className="h-48 w-64" /> : clinics.map((s, i) => <ServiceCard key={s.slug} service={s} tone={i} className="w-60 sm:w-64" />)}
          </Rail>
        </Reveal>
      </div>
    </section>
  );
}
