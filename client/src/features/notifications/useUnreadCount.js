// Число непрочитанных уведомлений - для счётчика у ссылки «Личный кабинет» и вкладки «Уведомления».
// Обновляется по сообщению WebSocket (инвалидация кэша), а без соединения - при переходе между
// страницами (refetchOnMount по умолчанию).
import { useQuery } from '@tanstack/react-query';
import { fetchNotifications } from '../../api/notifications';
import { queryKeys } from '../../api/queryKeys';
import { useAuth } from '../auth/authContext';

export function useUnreadCount() {
  const { user } = useAuth();
  const { data } = useQuery({
    queryKey: queryKeys.notifications.unreadCount,
    // Нужен только счётчик, поэтому запрашиваем одну запись.
    queryFn: () => fetchNotifications({ limit: 1, unreadOnly: true }),
    select: (page) => page.unreadCount,
    enabled: Boolean(user),
  });
  return data ?? 0;
}
