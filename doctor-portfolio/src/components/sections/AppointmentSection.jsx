import { usePortfolio } from '../../context/PortfolioContext';
import ClinicCard from '../common/ClinicCard';
import Reveal from '../common/Reveal';
import SectionHeading from '../ui/SectionHeading';

/** Two (or more) practice locations side by side, each with Book Now and directions. */
export default function AppointmentSection() {
  const { clinics, loading } = usePortfolio();
  if (!loading && !clinics.length) return null;

  return (
    <section id="appointment" className="section-y bg-slate-50/70 dark:bg-white/[0.02]" aria-labelledby="appointment-title">
      <div className="container-x">
        <SectionHeading
          id="appointment-title"
          align="center"
          eyebrow="Book an appointment"
          title="Consult at a"
          highlight="clinic near you"
          description="Choose a location and send your request on WhatsApp. The clinic will confirm your time."
        />
        <Reveal className="mt-7 grid gap-4 lg:grid-cols-2" selector="[data-reveal]">
          {loading
            ? [0, 1].map((i) => <span key={i} className="block h-72 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" aria-hidden="true" />)
            : clinics.map((c, i) => (
                <div data-reveal key={c._id} className="flex">
                  <ClinicCard clinic={c} index={i} className="w-full" />
                </div>
              ))}
        </Reveal>
      </div>
    </section>
  );
}
