import { and, count, desc, eq, isNull, or, sql } from 'drizzle-orm';
import { toOffset } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { notifications, subscriptions, users, vExhibitionCards } from '../../db/schema.js';

/** Данные выставки, по которым подбираются подписчики. */

/**
 * Создаёт уведомления о новой выставке подходящим подписчикам (в транзакции публикации).
 * Подписка подходит, если её город и категория пустые («любые») или совпадают с выставкой.
 * Заблокированные пользователи уведомлений не получают.
 */
export async function insertNotificationsForExhibition(tx, exhibition) {
  // Шаг 1. Получатели. DISTINCT - у пользователя может быть несколько подходящих подписок.
  const recipients = await tx
    .selectDistinct({ userId: subscriptions.userId })
    .from(subscriptions)
    .innerJoin(users, eq(users.id, subscriptions.userId))
    .where(
      and(
        eq(users.isBlocked, false),
        or(isNull(subscriptions.cityId), eq(subscriptions.cityId, exhibition.cityId)),
        or(isNull(subscriptions.categoryId), eq(subscriptions.categoryId, exhibition.categoryId)),
      ),
    );
  if (recipients.length === 0) return [];

  // Шаг 2. Одно уведомление на пользователя; повтор пары (user_id, exhibition_id) пропускается.
  return tx
    .insert(notifications)
    .values(
      recipients.map((recipient) => ({
        userId: recipient.userId,
        exhibitionId: exhibition.id,
      })),
    )
    .onConflictDoNothing()
    .returning();
}

/** Поля уведомления для ответа: вместе с краткими данными выставки. */
const notificationColumns = {
  id: notifications.id,
  createdAt: notifications.createdAt,
  readAt: notifications.readAt,
  exhibition: {
    id: vExhibitionCards.id,
    title: vExhibitionCards.title,
    cityName: vExhibitionCards.cityName,
    startDate: vExhibitionCards.startDate,
    endDate: vExhibitionCards.endDate,
  },
};

/** Страница уведомлений (сначала новые) + общее число и число непрочитанных. */
export async function findNotificationsPage(userId, options) {
  const ofUser = eq(notifications.userId, userId);
  const where = options.unreadOnly ? and(ofUser, isNull(notifications.readAt)) : ofUser;

  const [items, [counts]] = await Promise.all([
    db
      .select(notificationColumns)
      .from(notifications)
      .innerJoin(vExhibitionCards, eq(vExhibitionCards.id, notifications.exhibitionId))
      .where(where)
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(options.limit)
      .offset(toOffset(options.page, options.limit)),
    // Оба числа одним запросом: total - по выбранному фильтру, unread - всегда все непрочитанные.
    db
      .select({
        total: options.unreadOnly
          ? sql`count(*) FILTER (WHERE ${notifications.readAt} IS NULL)`.mapWith(Number)
          : count(),
        unread: sql`count(*) FILTER (WHERE ${notifications.readAt} IS NULL)`.mapWith(Number),
      })
      .from(notifications)
      .where(ofUser),
  ]);
  return { items, total: counts?.total ?? 0, unreadCount: counts?.unread ?? 0 };
}

/**
 * Отмечает уведомление прочитанным. Повторная отметка не меняет время прочтения (coalesce).
 * false - уведомления нет или оно чужое.
 */
export async function markRead(userId, notificationId) {
  const updated = await db
    .update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, notificationId), eq(notifications.userId, userId)))
    .returning({ id: notifications.id });
  return updated.length > 0;
}

/** Отмечает прочитанными все непрочитанные уведомления пользователя. */
export async function markAllRead(userId) {
  await db
    .update(notifications)
    .set({ readAt: sql`now()` })
    .where(and(eq(notifications.userId, userId), isNull(notifications.readAt)));
}
