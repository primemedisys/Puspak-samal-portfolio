import {
  Accessibility,
  Activity,
  Bone,
  Brain,
  Dumbbell,
  Footprints,
  HandHeart,
  HeartPulse,
  Hospital,
  Hourglass,
  Microscope,
  MoveDiagonal,
  PersonStanding,
  Pill,
  Scan,
  ScanSearch,
  ShieldCheck,
  ShieldPlus,
  Ship,
  Stethoscope,
  Syringe,
  Zap,
} from 'lucide-react';

/** Simple vertebrae icon (Lucide has no spine icon). Same props as a Lucide icon. */
export function SpineIcon({ className, ...props }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} {...props}>
      <rect x="8" y="2.5" width="8" height="4" rx="1.5" />
      <rect x="7.5" y="10" width="9" height="4" rx="1.5" />
      <rect x="8" y="17.5" width="8" height="4" rx="1.5" />
      <path d="M12 6.5V10M12 14v3.5M5 4.5h3M16 4.5h3M4.5 12h3M16.5 12h3M5 19.5h3M16 19.5h3" />
    </svg>
  );
}

// Icons the doctor can choose for clinical services and education categories (dashboard dropdown).
export const ICONS = {
  spine: SpineIcon,
  bone: Bone,
  activity: Activity,
  dumbbell: Dumbbell,
  scan: Scan,
  'scan-search': ScanSearch,
  zap: Zap,
  'move-diagonal': MoveDiagonal,
  hourglass: Hourglass,
  'shield-plus': ShieldPlus,
  'shield-check': ShieldCheck,
  microscope: Microscope,
  syringe: Syringe,
  footprints: Footprints,
  stethoscope: Stethoscope,
  'hand-heart': HandHeart,
  'heart-pulse': HeartPulse,
  'person-standing': PersonStanding,
  accessibility: Accessibility,
  brain: Brain,
  pill: Pill,
  hospital: Hospital,
  ship: Ship,
};

export const ICON_NAMES = Object.keys(ICONS);

export const iconFor = (name) => ICONS[name] || Stethoscope;
