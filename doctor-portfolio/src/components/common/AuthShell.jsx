import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, LockKeyhole, ShieldCheck, UsersRound } from 'lucide-react';
import ThemeToggle from '../ui/ThemeToggle';
import { media } from '../../config/media';
import { gsap, useGSAP } from '../../utils/gsap';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';

// Staff login pages show the clinic identity without waiting for the public content API.
const doctor = { name: 'Prof. Dr. Pushpak Samal', title: 'Orthopaedic & Spine Surgeon', motto: 'Your Spine, Your Strength, Our Care.' };

const points = [
  { icon: ShieldCheck, text: 'Role-based access for the doctor and reception team' },
  { icon: LockKeyhole, text: 'Patient records, recordings and transcripts stay private' },
  { icon: UsersRound, text: 'New receptionists are approved by the doctor' },
];

/** Layout shared by the staff sign-in pages: identity panel + glass form panel on a slowly drifting background. */
export default function AuthShell({ children }) {
  const reduced = usePrefersReducedMotion();
  const root = useRef(null);

  useGSAP(
    () => {
      if (reduced) return;
      gsap.utils.toArray('[data-orb]', root.current).forEach((el, i) => {
        gsap.to(el, { x: i % 2 ? -50 : 60, y: i % 2 ? 40 : -35, duration: 9 + i * 2, ease: 'sine.inOut', repeat: -1, yoyo: true });
      });
    },
    { scope: root, dependencies: [reduced] }
  );

  return (
    <div ref={root} className="grid min-h-dvh bg-slate-50 lg:grid-cols-[1fr_1fr] dark:bg-coal">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col">
        <div data-orb aria-hidden="true" className="absolute -top-24 -right-24 size-96 rounded-full bg-brand-500/35 blur-3xl" />
        <div data-orb aria-hidden="true" className="absolute -bottom-32 -left-16 size-96 rounded-full bg-accent-500/20 blur-3xl" />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.05)_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)] bg-[size:48px_48px]"
        />

        <Link to="/" className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-2xl bg-white">
            <img src={media.logo} alt="" className="size-8" />
          </span>
          <span>
            <span className="block font-bold">{doctor.name}</span>
            <span className="block text-sm text-brand-200">{doctor.title}</span>
          </span>
        </Link>

        <div className="relative mt-auto">
          <p className="text-xs font-semibold tracking-[0.18em] text-accent-300 uppercase">Clinic workspace</p>
          <h2 className="mt-4 max-w-md text-4xl leading-tight font-bold text-white xl:text-5xl">
            Patient care, <span className="text-accent-300">organised.</span>
          </h2>
          <ul className="mt-8 space-y-4">
            {points.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-slate-200">
                <span className="grid size-9 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <Icon className="size-[18px] text-accent-300" aria-hidden="true" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative mt-12 flex items-center gap-4 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
          <img src={media.doctorAvatar} alt="" className="size-14 rounded-xl bg-white object-cover object-top" />
          <blockquote className="text-lg leading-snug font-medium text-white">“{doctor.motto}”</blockquote>
        </figure>
      </aside>

      {/* Form panel */}
      <main className="relative flex flex-col overflow-hidden px-4 py-5 sm:px-10">
        <div data-orb aria-hidden="true" className="absolute top-10 -right-20 size-80 rounded-full bg-brand-400/20 blur-3xl dark:bg-purple-500/15" />
        <div data-orb aria-hidden="true" className="absolute -bottom-10 -left-20 size-80 rounded-full bg-accent-400/20 blur-3xl dark:bg-brand-500/15" />

        <div className="relative flex items-center justify-between">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-brand-700 dark:text-slate-300 dark:hover:text-brand-300">
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to website
          </Link>
          <ThemeToggle />
        </div>
        <div className="relative flex flex-1 items-center justify-center py-8">
          <motion.div
            className="glass w-full max-w-md rounded-3xl p-6 shadow-lift sm:p-8"
            initial={reduced ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
