import PageHeader from '../components/common/PageHeader';
import Reveal from '../components/common/Reveal';
import { TestimonialCard } from '../components/common/Cards';
import VideoTestimonialsSection from '../components/sections/VideoTestimonialsSection';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';

export default function Testimonials() {
  const { testimonials, videos, loading } = usePortfolio();
  usePageTitle('Testimonials', 'Patient feedback and video testimonials, published with consent.');

  return (
    <>
      <PageHeader eyebrow="Testimonials" title="Patient experiences" description="Feedback and stories shared with the patients’ permission. Private medical details are never published." crumbs={[{ label: 'Testimonials' }]} />
      {testimonials.length > 0 && (
        <section className="container-x section-y">
          <Reveal className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" selector="[data-reveal]">
            {testimonials.map((t, i) => (
              <div data-reveal key={t._id} className="flex">
                <TestimonialCard item={t} tone={i} className="w-full" />
              </div>
            ))}
          </Reveal>
        </section>
      )}
      <VideoTestimonialsSection />
      {!loading && !testimonials.length && !videos.length && <p className="container-x section-y text-sm text-slate-500 dark:text-slate-400">Testimonials will appear here once published.</p>}
    </>
  );
}
