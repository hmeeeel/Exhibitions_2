// Только для администратора: гость - вход, пользователь без роли - страница «403. Нет доступа».
import { ROLES } from '@app/shared';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuth } from '../features/auth/authContext';
import { ForbiddenPage } from '../pages/ForbiddenPage';
import { buildLoginPath } from '../utils/safeNext';

export function RequireAdmin() {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to={buildLoginPath(location.pathname + location.search)} replace />;
  if (user.role !== ROLES.ADMIN) return <ForbiddenPage />;
  return <Outlet />;
}
