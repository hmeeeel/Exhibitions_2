import { ERROR_CODES, LIVE_SCOPES } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { publishChange, publishNotifications } from '../../ws/notificationHub.js';
import * as notificationsRepo from './notifications.repo.js';

/** Создаёт уведомления подписчикам (вызывается из exhibitionsService.publishExhibition). */
export function createForExhibition(tx, exhibition) {
  return notificationsRepo.insertNotificationsForExhibition(tx, exhibition);
}

/**
 * Отправляет созданные уведомления открытым WebSocket-соединениям получателей.
 * Вызывать только ПОСЛЕ фиксации транзакции, в которой уведомления созданы.
 */
export function deliver(created, exhibition) {
  const deliveries = created.map((row) => ({
    userId: row.userId,
    message: {
      type: 'notification.created',
      notification: {
        id: row.id,
        exhibition: {
          id: exhibition.id,
          title: exhibition.title,
          cityName: exhibition.cityName,
          startDate: exhibition.startDate,
          endDate: exhibition.endDate,
        },
        createdAt: row.createdAt.toISOString(),
      },
    },
  }));
  publishNotifications(deliveries);
}

export async function listNotifications(userId, query) {
  const { items, total, unreadCount } = await notificationsRepo.findNotificationsPage(
    userId,
    query,
  );
  return {
    items: items.map((item) => ({
      ...item,
      createdAt: item.createdAt.toISOString(),
      readAt: item.readAt?.toISOString() ?? null,
    })),
    total,
    page: query.page,
    limit: query.limit,
    unreadCount,
  };
}

export async function markRead(userId, notificationId) {
  const found = await notificationsRepo.markRead(userId, notificationId);
  // Чужое уведомление - тоже 404: не сообщаем, что такой id существует.
  if (!found) throw new AppError(404, ERROR_CODES.NOT_FOUND);
  // Счётчик непрочитанных в других вкладках пользователя.
  publishChange({ userId }, [LIVE_SCOPES.NOTIFICATIONS]);
}

export async function markAllRead(userId) {
  await notificationsRepo.markAllRead(userId);
  publishChange({ userId }, [LIVE_SCOPES.NOTIFICATIONS]);
}
