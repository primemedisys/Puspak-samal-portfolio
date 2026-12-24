import PageHeader from '../components/common/PageHeader';
import { usePortfolio } from '../context/PortfolioContext';
import usePageTitle from '../hooks/usePageTitle';

// Plain-language notice describing what this website actually does with data. The clinic should review it before launch.
export default function PrivacyPolicy() {
  usePageTitle('Privacy Policy');
  const { profile, contact } = usePortfolio();
  const reach = [contact.email, contact.phones?.[0]?.display].filter(Boolean).join(' or ');

  const sections = [
    {
      title: 'What we collect',
      body: [
        'Contact form: your name, phone number, optional email address, subject and message.',
        'Appointment requests: the patient’s name, mobile number, optional email, chosen clinic, preferred date and time, and the reason for the visit.',
        'Website chat: your name, mobile number and the messages you type to the clinic’s AI assistant.',
        'Please do not send medical reports, diagnoses or detailed medical history through the website. These are discussed during your consultation.',
      ],
    },
    {
      title: 'How we use it',
      body: [
        'Only to reply to you and arrange your appointment. An appointment request is not a confirmed booking until the clinic confirms it.',
        'We do not sell your information or use it for advertising.',
      ],
    },
    {
      title: 'Who can see it',
      body: ['Messages, requests and chats are stored securely and can be viewed only by the doctor and authorised clinic staff through a password-protected system.'],
    },
    {
      title: 'Third-party services',
      body: [
        'Appointment requests open WhatsApp with your message filled in; it is sent only when you press Send, and WhatsApp’s own privacy policy applies.',
        'Website chat replies are produced by the clinic’s AI assistant service. The assistant is not a doctor and cannot diagnose.',
        'Videos play through YouTube in privacy-enhanced mode and maps are provided by Google Maps. These services may set their own cookies when you use them.',
      ],
    },
    {
      title: 'Cookies and storage',
      body: ['This website does not use advertising or tracking cookies. A login cookie is used only by clinic staff.'],
    },
    {
      title: 'Your choices',
      body: [`To ask what we hold about you, or to have your details deleted, contact the clinic${reach ? ` at ${reach}` : ''}.`],
    },
  ];

  return (
    <>
      <PageHeader title="Privacy Policy" description={`How the ${profile.name} website handles your information.`} crumbs={[{ label: 'Privacy Policy' }]} />
      <section className="section-y">
        <div className="container-x max-w-3xl space-y-7">
          {sections.map((s) => (
            <div key={s.title}>
              <h2 className="text-lg">{s.title}</h2>
              <div className="mt-2 space-y-2 text-[15px] leading-relaxed">
                {s.body.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
