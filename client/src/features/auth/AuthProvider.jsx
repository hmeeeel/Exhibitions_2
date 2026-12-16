// Провайдер авторизации. При запуске загружает GET /api/auth/me; пока запрос идёт -
// общий индикатор загрузки на весь экран, чтобы страницы не «мигали» состоянием гостя.
//
// Подключается в корневом маршруте (внутри роутера), потому что при истёкшей сессии
// нужен переход на страницу входа (useNavigate).
import { UI_TEXTS } from '@app/shared';
import { notifications } from '@mantine/notifications';
import { hashKey, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { fetchCurrentUser, logout as logoutRequest } from '../../api/auth';
import { setSessionExpiredHandler } from '../../api/http';
import { queryKeys } from '../../api/queryKeys';
import { LoadingState } from '../../components/LoadingState';
import { buildLoginPath } from '../../utils/safeNext';
import { AuthContext } from './authContext';

// Ключи в кэше сравниваются по «хешу» (строке), а не по ссылке на массив.
const meQueryHash = hashKey(queryKeys.me);

/**
 * Убирает из кэша всё, что относится к пользователю, и делает его гостем:
 * следующий вошедший не увидит чужих данных (списков, уведомлений).
 */
function forgetUser(queryClient) {
  queryClient.removeQueries({
    predicate: (query) => query.queryHash !== meQueryHash,
  });
  queryClient.setQueryData(queryKeys.me, null);
}

export function AuthProvider({ children }) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const user = meQuery.data ?? null;

  function setUser(nextUser) {
    queryClient.setQueryData(queryKeys.me, nextUser);
  }

  async function logout() {
    try {
      await logoutRequest();
    } finally {
      // Даже если сервер недоступен, в этом браузере пользователь должен выйти.
      forgetUser(queryClient);
    }
  }

  async function refetchUser() {
    await meQuery.refetch();
  }

  // Внешняя система - модуль запросов: сообщаем ему, что делать, когда сессия истекла.
  // Обработчик пересоздаётся при смене адреса, чтобы в next попадала текущая страница.
  const currentPath = location.pathname + location.search;
  useEffect(() => {
    setSessionExpiredHandler(() => {
      // Гость не мог «потерять» сессию - сообщение показываем только вошедшему.
      if (!queryClient.getQueryData(queryKeys.me)) return;
      forgetUser(queryClient);
      notifications.show({ color: 'gray', message: UI_TEXTS.sessionExpired });
      navigate(buildLoginPath(currentPath), { replace: true });
    });
    return () => setSessionExpiredHandler(() => {});
  }, [queryClient, navigate, currentPath]);

  if (meQuery.isPending) return <LoadingState fullScreen />;

  const value = { user, setUser, logout, refetchUser };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
