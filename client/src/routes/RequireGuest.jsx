// Только для гостя (вход, регистрация). Вошедший уходит туда, куда вёл параметр next, или в каталог.
import { Navigate, Outlet, useSearchParams } from 'react-router';
import { useAuth } from '../features/auth/authContext';
import { safeNext } from '../utils/safeNext';

export function RequireGuest() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  if (user) return <Navigate to={safeNext(searchParams.get('next'))} replace />;
  return <Outlet />;
}
