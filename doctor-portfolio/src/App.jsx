import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import PublicLayout from './components/layout/PublicLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import Home from './pages/Home';

// Inner pages load on demand so the homepage bundle stays small.
const About = lazy(() => import('./pages/About'));
const Services = lazy(() => import('./pages/Services'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const Testimonials = lazy(() => import('./pages/Testimonials'));
const Videos = lazy(() => import('./pages/Videos'));
const Blogs = lazy(() => import('./pages/Blogs'));
const BlogDetail = lazy(() => import('./pages/BlogDetail'));
const Contact = lazy(() => import('./pages/Contact'));
const PatientEducation = lazy(() => import('./pages/PatientEducation'));
const EducationCategory = lazy(() => import('./pages/EducationCategory'));
const EducationArticle = lazy(() => import('./pages/EducationArticle'));
const PrivacyPolicy = lazy(() => import('./pages/PrivacyPolicy'));
const NotFound = lazy(() => import('./pages/NotFound'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
// The dashboard is a separate chunk – public visitors never download it.
const DashboardRoutes = lazy(() => import('./dashboard/DashboardRoutes'));

function PageFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center" role="status" aria-label="Loading page">
      <span className="size-8 animate-spin rounded-full border-[3px] border-brand-100 border-t-brand-600" />
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="expertise" element={<Navigate to="/services" replace />} />
          <Route path="patient-education" element={<PatientEducation />} />
          <Route path="patient-education/article/:slug" element={<EducationArticle />} />
          <Route path="patient-education/:slug" element={<EducationCategory />} />
          <Route path="services" element={<Services />} />
          <Route path="services/:slug" element={<ServiceDetail />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="videos" element={<Videos />} />
          <Route path="blogs" element={<Blogs />} />
          <Route path="blogs/:slug" element={<BlogDetail />} />
          <Route path="contact" element={<Contact />} />
          <Route path="privacy-policy" element={<PrivacyPolicy />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />
        <Route path="forgot-password" element={<ForgotPassword />} />
        <Route path="reset-password" element={<ResetPassword />} />

        <Route
          path="admin/*"
          element={
            <ProtectedRoute roles={['admin']}>
              <DashboardRoutes role="admin" />
            </ProtectedRoute>
          }
        />
        <Route
          path="reception/*"
          element={
            <ProtectedRoute roles={['receptionist']}>
              <DashboardRoutes role="receptionist" />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Suspense>
  );
}
