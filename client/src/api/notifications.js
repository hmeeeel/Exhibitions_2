// Уведомления  по WebSocket (useLiveSocket),
// а этот список - источник истины: после переподключения он запрашивается заново.
import { API_ROUTES, buildPath } from '@app/shared';
import { request, withQuery } from './http';

export function fetchNotifications(params) {
  return request('GET', withQuery(API_ROUTES.ME.NOTIFICATIONS, params));
}

export function markNotificationRead(id) {
  return request('POST', buildPath(API_ROUTES.ME.NOTIFICATION_READ, { id }));
}

export function markAllNotificationsRead() {
  return request('POST', API_ROUTES.ME.NOTIFICATIONS_READ_ALL);
}
