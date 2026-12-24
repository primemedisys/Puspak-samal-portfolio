import { Navigate, useLocation } from 'react-router-dom';
import { homeFor, useAuth } from '../../context/AuthContext';

export function FullPageSpinner({ label = 'Loading' }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-slate-50 dark:bg-night" role="status" aria-label={label}>
      <span className="size-10 animate-spin rounded-full border-4 border-brand-100 border-t-brand-600 dark:border-white/10 dark:border-t-brand-400" />
    </div>
  );
}

/**
 * Guards dashboard routes in the browser. This is for navigation only –
 * every API route is independently protected by the Express auth and role middleware.
 */
export default function ProtectedRoute({ roles, children }) {
  const { user, checking } = useAuth();
  const location = useLocation();

  if (checking) return <FullPageSpinner label="Checking your session" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
