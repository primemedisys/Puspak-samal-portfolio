import { ArrowRight } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { TestimonialCard } from '../common/Cards';
import Rail from '../common/Rail';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';
import Button from '../ui/Button';

/** Written patient feedback (published with consent), auto-scrolling right-to-left. */
export default function FeedbackSection({ showAll = false }) {
  const { testimonials } = usePortfolio();
  if (!testimonials.length) return null;

  return (
    <section id="feedback" className="section-y" aria-labelledby="feedback-title">
      <div className="container-x">
        <SectionHeading
          id="feedback-title"
          eyebrow="Patient feedback"
          title="What patients"
          highlight="say"
          description="Shared with the patients’ permission. Private medical details are never published."
          action={
            !showAll && (
              <Button to="/testimonials" variant="secondary" size="sm" icon={ArrowRight}>
                All testimonials
              </Button>
            )
          }
        />
        <Reveal className="mt-6">
          <Rail label="Patient feedback" autoScroll speed={30}>
            {testimonials.map((t, i) => (
              <TestimonialCard key={t._id} item={t} tone={i} className="w-[min(82vw,300px)] sm:w-[300px]" />
            ))}
          </Rail>
        </Reveal>
      </div>
    </section>
  );
}
