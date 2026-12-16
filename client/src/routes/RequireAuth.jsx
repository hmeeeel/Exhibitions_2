// Только для вошедших. Гость уходит на /login?next=<текущая страница> и после входа вернётся сюда.
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../features/auth/authContext';
import { buildLoginPath } from '../utils/safeNext';

export function RequireAuth() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to={buildLoginPath(location.pathname + location.search)} replace />;
  return <Outlet />;
}
