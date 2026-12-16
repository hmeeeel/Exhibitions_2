// WebSocket сервера - единственный Effect с внешним соединением.
// Открыт на любой странице, и у гостя тоже. Два вида сообщений:
//  - notification.created - новое уведомление: всплывающее сообщение и обновление списка/счётчика;
//  - data.changed - изменились данные (выставка добавлена, заявка рассмотрена...): перезапрашиваются
//    только запросы этих областей (invalidateScopes), страницу обновлять вручную не нужно.
// Источник истины - сервер: после обрыва связи все данные на экране перечитываются,
// поэтому изменения, случившиеся во время обрыва, не теряются.
import { UI_TEXTS, WS_RECONNECT_MS, WS_ROUTE } from '@app/shared';
import { notifications } from '@mantine/notifications';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { fetchNotifications } from '../../api/notifications';
import { queryKeys } from '../../api/queryKeys';
import { formatDateRange } from '../../utils/format';
import { useAuth } from '../auth/authContext';
import { invalidateScopes } from './invalidateScopes';

/** Адрес WebSocket на том же сервере, что и страница (при разработке его проксирует Vite). */
function socketUrl() {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}${WS_ROUTE}`;
}

function isObjectWithType(data) {
  return typeof data === 'object' && data !== null && 'type' in data;
}

function isNotificationCreated(data) {
  return isObjectWithType(data) && data.type === 'notification.created' && 'notification' in data;
}

function isDataChanged(data) {
  return (
    isObjectWithType(data) &&
    data.type === 'data.changed' &&
    'scopes' in data &&
    Array.isArray(data.scopes)
  );
}

/** Новое уведомление: обновить список и счётчик, показать всплывающее сообщение. */
function showNotification(queryClient, message) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
  const { exhibition } = message.notification;
  notifications.show({
    color: 'ultramarine',
    title: UI_TEXTS.newNotificationTitle,
    message: `${exhibition.title} · ${exhibition.cityName}, ${formatDateRange(exhibition.startDate, exhibition.endDate)}`,
  });
}

export function useLiveSocket() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  // При входе и выходе соединение открывается заново: сервер узнаёт пользователя по cookie
  // только при рукопожатии.
  const userId = user?.id ?? null;

  useEffect(() => {
    // disposed - Effect завершён (выход, смена пользователя, StrictMode): переподключаться нельзя.
    let disposed = false;
    let socket = null;
    let reconnectTimer;

    function handleMessage(event) {
      let data;
      try {
        data = JSON.parse(event.data);
      } catch {
        return; // не JSON - не наше сообщение
      }
      if (isNotificationCreated(data)) showNotification(queryClient, data);
      else if (isDataChanged(data)) invalidateScopes(queryClient, data.scopes);
    }

    function connect(isReconnect) {
      socket = new WebSocket(socketUrl());
      socket.onopen = () => {
        // Пока связи не было, данные могли измениться - перечитываем всё, что на экране.
        if (isReconnect) void queryClient.invalidateQueries();
      };
      socket.onmessage = handleMessage;
      socket.onclose = () => {
        if (disposed) return;
        reconnectTimer = window.setTimeout(reconnect, WS_RECONNECT_MS);
      };
    }

    /**
     * Повторное подключение. Вошедшему пользователю сначала нужен обычный запрос к API:
     * если access-токен истёк (живёт 15 минут), модуль запросов обновит сессию, и рукопожатие
     * получит новую cookie. Гостю обновлять нечего - он подключается сразу.
     * Ошибку запроса игнорируем - следующая попытка будет через WS_RECONNECT_MS.
     */
    async function reconnect() {
      if (userId !== null) {
        try {
          await fetchNotifications({ limit: 1, unreadOnly: true });
        } catch {
          // сеть или сервер недоступны - всё равно пробуем, onclose запланирует новую попытку
        }
      }
      if (!disposed) connect(true);
    }

    connect(false);

    return () => {
      disposed = true;
      window.clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [userId, queryClient]);
}
