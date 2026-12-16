// Маршруты с :id: нечисловой id (/exhibitions/abc) сразу даёт «Не найдено», без запроса к серверу.
import { Outlet } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { useIdParam } from '../utils/useIdParam';

export function RequireNumericId() {
  if (useIdParam() === null) return <NotFoundPage />;
  return <Outlet />;
}
