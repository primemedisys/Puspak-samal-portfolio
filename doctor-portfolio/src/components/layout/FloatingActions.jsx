import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Phone, Share2, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import ChatWidget from '../common/ChatWidget';
import SocialIcon from '../ui/SocialIcon';
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion';
import useMediaQuery from '../../hooks/useMediaQuery';
import { SOCIAL_LABELS, telHref, whatsappUrl } from '../../utils/contact';
import { cn } from '../../utils/cn';
import { SOCIAL_BRANDS } from '../../config/social';

const ORDER = ['linkedin', 'facebook', 'instagram', 'youtube'];

/** Right: share button that opens a radial ("flower") social menu. */
function SocialFlower() {
  const { social, contact } = usePortfolio();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const desktop = useMediaQuery('(min-width: 768px)');
  const reduced = usePrefersReducedMotion();
  const wa = whatsappUrl(contact.whatsapp);
  const items = [
    ...ORDER.filter((id) => social[id]).map((id) => ({ id, label: SOCIAL_LABELS[id], url: social[id] })),
    ...(wa ? [{ id: 'whatsapp', label: 'WhatsApp', url: wa }] : []),
  ];

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    window.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  if (!items.length) return null;
  // Desktop: fan out to the left of a button at the right edge. Mobile: fan up-and-left, above WhatsApp and the assistant.
  const [from, to] = desktop ? [250, 110] : [270, 180];
  const radius = desktop ? 76 : 112; // the mobile quarter circle needs a wider arc so icons do not overlap
  const angle = (i) => (items.length === 1 ? 0 : from + ((to - from) * i) / (items.length - 1));

  return (
    <div ref={ref} className={cn('fixed right-3 z-40 sm:right-5', desktop ? 'top-1/2 -translate-y-1/2' : 'bottom-[8.5rem]')}>
      <AnimatePresence>
        {open &&
          items.map((item, i) => {
            const rad = (angle(i) * Math.PI) / 180;
            return (
              <motion.a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={item.label}
                title={item.label}
                style={{ background: SOCIAL_BRANDS[item.id], '--glow': item.id === 'instagram' ? '#DD2A7B' : SOCIAL_BRANDS[item.id] }}
                className="absolute top-0.5 left-0.5 grid size-10 place-items-center rounded-full border border-white/50 text-white shadow-lift backdrop-blur-md transition-[box-shadow,filter] hover:brightness-110 hover:shadow-[0_0_0_4px_color-mix(in_srgb,var(--glow)_28%,transparent),0_8px_22px_-6px_var(--glow)]"
                initial={reduced ? { opacity: 0 } : { x: 0, y: 0, scale: 0.4, opacity: 0 }}
                animate={{ x: Math.cos(rad) * radius, y: Math.sin(rad) * radius, scale: 1, opacity: 1 }}
                exit={reduced ? { opacity: 0 } : { x: 0, y: 0, scale: 0.4, opacity: 0, transition: { duration: 0.18 } }}
                transition={{ type: 'spring', stiffness: 420, damping: 24, delay: reduced ? 0 : i * 0.035 }}
              >
                <SocialIcon id={item.id} className="size-[18px]" />
              </motion.a>
            );
          })}
      </AnimatePresence>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? 'Close social links' : 'Open social links'}
        className="relative grid size-11 place-items-center rounded-full border border-white/40 bg-brand-600/90 text-white shadow-lift backdrop-blur-md transition hover:shadow-glow"
      >
        <motion.span animate={{ rotate: open ? 90 : 0 }} transition={{ duration: 0.2 }} className="grid place-items-center">
          {open ? <X className="size-5" /> : <Share2 className="size-5" />}
        </motion.span>
      </button>
    </div>
  );
}

/** The homepage hero has its own "Follow" panel, so the floating social button waits until it is scrolled past. */
function usePastHero() {
  const { pathname } = useLocation();
  const [past, setPast] = useState(false);
  useEffect(() => {
    const update = () => setPast(window.scrollY > window.innerHeight * 0.55);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [pathname]);
  return pathname !== '/' || past;
}

export default function FloatingActions() {
  const showSocial = usePastHero();
  const { contact } = usePortfolio();
  const [chatOpen, setChatOpen] = useState(false);
  const closeChat = useCallback(() => setChatOpen(false), []);
  const phone = contact.phones?.[0];
  const wa = whatsappUrl(contact.whatsapp, 'Hello, I would like to enquire about a consultation.');

  return createPortal(
    <>
      {/* Phones skip the share button: the social links are in the hero and the footer. */}
      {showSocial && (
        <div className="max-md:hidden">
          <SocialFlower />
        </div>
      )}

      {phone && (
        <a
          href={telHref(phone.tel)}
          aria-label={`Call ${phone.display || phone.tel}`}
          className="glass fixed bottom-4 left-3 z-40 grid size-11 max-sm:bottom-3 max-sm:left-2 max-sm:size-9 place-items-center rounded-full text-brand-700 shadow-lift transition hover:shadow-glow sm:left-4 dark:text-brand-300"
        >
          <span className="absolute inset-0 animate-pulse-ring rounded-full border-2 border-brand-400" aria-hidden="true" />
          <Phone className="size-[18px]" />
        </a>
      )}

      <div className="fixed right-3 bottom-4 z-40 flex flex-col items-center gap-2.5 max-sm:right-2 max-sm:bottom-3 max-sm:gap-2 sm:right-5">
        {wa && !chatOpen && (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat on WhatsApp"
            className="grid size-11 place-items-center rounded-full border border-white/40 bg-[#25D366]/95 max-sm:size-9 text-white shadow-lift backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-[0_8px_22px_-6px_#25D366]"
          >
            <SocialIcon id="whatsapp" className="size-5" />
          </a>
        )}
        <button
          type="button"
          onClick={() => setChatOpen((o) => !o)}
          aria-expanded={chatOpen}
          aria-label={chatOpen ? 'Close the clinic assistant' : 'Ask the clinic assistant'}
          className="group relative grid size-12 max-sm:size-10 place-items-center rounded-full border border-white/40 bg-brand-600/90 text-white shadow-lift backdrop-blur-md transition hover:-translate-y-0.5 hover:shadow-glow"
        >
          {chatOpen ? <X className="size-5" /> : <Bot className="size-[22px]" />}
          {!chatOpen && (
            <span className="glass pointer-events-none absolute right-full mr-2 hidden rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap text-ink dark:text-white opacity-0 shadow-soft transition group-hover:opacity-100 md:block">
              Ask the assistant
            </span>
          )}
        </button>
      </div>

      <ChatWidget open={chatOpen} onClose={closeChat} />
    </>,
    document.body
  );
}
