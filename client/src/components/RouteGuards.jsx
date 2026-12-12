import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';
import { postLoginPath } from '../utils/redirect.js';
import { Spinner } from './Spinner.jsx';

/** Renders child routes only for signed-in users; otherwise redirects to login. */
export function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <Spinner fullPage label="Checking your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}

/**
 * Login/register pages: signed-in users are sent to the app instead. This also
 * runs right after a successful login (the user state changes), so it must
 * honour the original destination too.
 */
export function RedirectIfAuthenticated() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <Spinner fullPage label="Checking your session…" />;
  if (user) return <Navigate to={postLoginPath(location)} replace />;
  return <Outlet />;
}
