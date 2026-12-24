import PageHeader from '../components/common/PageHeader';
import AppointmentSection from '../components/sections/AppointmentSection';
import ContactSection from '../components/sections/ContactSection';
import ContactActions from '../components/common/ContactActions';
import usePageTitle from '../hooks/usePageTitle';

export default function Contact() {
  usePageTitle('Contact', 'Clinic addresses, timings, phone, WhatsApp and the enquiry form for Prof. Dr. Pushpak Samal.');
  return (
    <>
      <PageHeader eyebrow="Contact" title="Contact & appointments" description="Clinic locations, timings and how to reach the team." crumbs={[{ label: 'Contact' }]} />
      <ContactActions />
      <AppointmentSection />
      <ContactSection />
    </>
  );
}
