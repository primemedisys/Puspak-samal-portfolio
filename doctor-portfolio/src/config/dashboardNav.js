import {
  Award,
  BookOpen,
  BrainCircuit,
  Building2,
  CalendarClock,
  FileText,
  Globe,
  GraduationCap,
  History,
  LayoutDashboard,
  MessageSquareQuote,
  MessagesSquare,
  Newspaper,
  PhoneCall,
  Settings,
  Stethoscope,
  UserCog,
  UserRound,
  UsersRound,
  Video,
} from 'lucide-react';

// Separate workspaces and menus for each role. The menus only control navigation –
// the backend enforces the same permissions independently (e.g. /ai/* and /users are admin-only).
// `badge` keys are filled from live dashboard counts.
export const dashboardNav = {
  admin: [
    { label: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'Patients', to: '/admin/patients', icon: UsersRound },
    { label: 'Follow-ups', to: '/admin/follow-ups', icon: CalendarClock, badge: 'followUpsDue' },
    { label: 'Call Management', to: '/admin/calls', icon: PhoneCall, end: true },
    { label: 'Call History', to: '/admin/calls/history', icon: History },
    { label: 'Live Chat', to: '/admin/chat', icon: MessagesSquare, badge: 'chatAttention' },
    { label: 'AI Training', to: '/admin/ai-training', icon: BrainCircuit },
    { label: 'Staff & Approvals', to: '/admin/staff', icon: UserCog, badge: 'pendingStaff' },
    { label: 'Settings', to: '/admin/settings', icon: Settings },
  ],
  receptionist: [
    { label: 'Today', to: '/reception', icon: LayoutDashboard, end: true },
    { label: 'Patients', to: '/reception/patients', icon: UsersRound },
    { label: 'Follow-ups', to: '/reception/follow-ups', icon: CalendarClock, badge: 'followUpsDue' },
    { label: 'Call Management', to: '/reception/calls', icon: PhoneCall, end: true },
    { label: 'Call History', to: '/reception/calls/history', icon: History },
    { label: 'Live Chat', to: '/reception/chat', icon: MessagesSquare, badge: 'chatAttention' },
    { label: 'My Account', to: '/reception/account', icon: UserRound },
  ],
};

// Doctor (admin) only: the Portfolio module manages the public website. It is a separate menu from the
// AI Voice Agent module; the API rejects every Portfolio write from a receptionist regardless.
export const portfolioNav = [
  { label: 'Website Overview', to: '/admin/portfolio', icon: Globe, end: true },
  { label: 'Profile & Homepage', to: '/admin/portfolio/settings', icon: UserRound },
  { label: 'Blogs', to: '/admin/portfolio/blogs', icon: Newspaper },
  { label: 'Patient Education', to: '/admin/portfolio/education', icon: GraduationCap },
  { label: 'Education Articles', to: '/admin/portfolio/articles', icon: FileText },
  { label: 'Testimonials', to: '/admin/portfolio/testimonials', icon: MessageSquareQuote },
  { label: 'Patient Videos', to: '/admin/portfolio/videos', icon: Video },
  { label: 'Awards', to: '/admin/portfolio/awards', icon: Award },
  { label: 'Publications', to: '/admin/portfolio/publications', icon: BookOpen },
  { label: 'Clinical Services', to: '/admin/portfolio/services', icon: Stethoscope },
  { label: 'Clinics & Appointments', to: '/admin/portfolio/clinics', icon: Building2 },
];

export const adminModules = [
  { id: 'ai', label: 'AI Voice Agent', to: '/admin' },
  { id: 'portfolio', label: 'Portfolio', to: '/admin/portfolio' },
];

// Sidebar heading for each workspace.
export const workspace = {
  admin: { title: 'Doctor workspace', accent: 'from-brand-600 to-brand-800' },
  receptionist: { title: 'Reception desk', accent: 'from-accent-500 to-accent-700' },
};

export const roleLabel = { admin: 'Admin / Doctor', receptionist: 'Receptionist' };
