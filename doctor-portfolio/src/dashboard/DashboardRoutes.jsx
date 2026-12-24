import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Overview from './pages/Overview';
import ReceptionOverview from './pages/ReceptionOverview';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import FollowUps from './pages/FollowUps';
import CallManagement from './pages/CallManagement';
import CallHistory from './pages/CallHistory';
import CallDetails from './pages/CallDetails';
import LiveChat from './pages/LiveChat';
import AITraining from './pages/AITraining';
import Staff from './pages/Staff';
import Settings from './pages/Settings';

// Portfolio (website CMS) – doctor only, loaded on demand.
const PortfolioOverview = lazy(() => import('./portfolio/PortfolioOverview'));
const SiteSettings = lazy(() => import('./portfolio/SiteSettings'));
const ContentManager = lazy(() => import('./portfolio/ContentManager'));
const CMS_PAGES = ['blogs', 'education', 'articles', 'testimonials', 'videos', 'awards', 'publications', 'services', 'clinics'];

const lazyPage = (el) => <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-white/5" />}>{el}</Suspense>;

/**
 * Dashboard routes for one role. App.jsx mounts this at /admin/* (admin) and /reception/*
 * (receptionist) behind ProtectedRoute, so each role has its own URL space, home page and menu.
 *
 * Shared pages (patients, follow-ups, calls) adapt to the role – e.g. archiving is admin-only.
 * Admin-only pages (AI Training, Staff, category settings, the Portfolio module) are not registered for the
 * receptionist, and the API rejects those requests with 403 regardless.
 */
const shared = (
  <>
    <Route path="patients" element={<Patients />} />
    <Route path="patients/:id" element={<PatientDetail />} />
    <Route path="follow-ups" element={<FollowUps />} />
    <Route path="calls" element={<CallManagement />} />
    <Route path="calls/history" element={<CallHistory />} />
    <Route path="calls/:id" element={<CallDetails />} />
    <Route path="chat" element={<LiveChat />} />
  </>
);

export default function DashboardRoutes({ role }) {
  const isAdmin = role === 'admin';
  return (
    <Routes>
      <Route element={<DashboardLayout />}>
        {isAdmin ? (
          <>
            <Route index element={<Overview />} />
            {shared}
            <Route path="ai-training" element={<AITraining />} />
            <Route path="staff" element={<Staff />} />
            <Route path="settings" element={<Settings />} />
            <Route path="portfolio" element={lazyPage(<PortfolioOverview />)} />
            <Route path="portfolio/settings" element={lazyPage(<SiteSettings />)} />
            {CMS_PAGES.map((key) => (
              <Route key={key} path={`portfolio/${key}`} element={lazyPage(<ContentManager key={key} typeKey={key} />)} />
            ))}
          </>
        ) : (
          <>
            <Route index element={<ReceptionOverview />} />
            {shared}
            <Route path="account" element={<Settings />} />
          </>
        )}
        <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/reception'} replace />} />
      </Route>
    </Routes>
  );
}
