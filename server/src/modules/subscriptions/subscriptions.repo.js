import { and, asc, count, eq } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { categories, cities, subscriptions, users } from '../../db/schema.js';

/**
 * Подписка с названиями категории и города. LEFT JOIN: пустая категория или город означает «любые»,
 * тогда соответствующие поля придут null.
 */
function selectSubscriptions(executor) {
  return executor
    .select({
      id: subscriptions.id,
      categoryId: categories.id,
      categoryName: categories.name,
      cityId: cities.id,
      cityName: cities.name,
    })
    .from(subscriptions)
    .leftJoin(categories, eq(categories.id, subscriptions.categoryId))
    .leftJoin(cities, eq(cities.id, subscriptions.cityId));
}

/** Подписки пользователя в порядке создания. */
export function findUserSubscriptions(userId) {
  return selectSubscriptions(db)
    .where(eq(subscriptions.userId, userId))
    .orderBy(asc(subscriptions.createdAt), asc(subscriptions.id));
}

export async function findSubscriptionById(executor, subscriptionId) {
  const [row] = await selectSubscriptions(executor).where(eq(subscriptions.id, subscriptionId));
  return row;
}

/** Блокирует строку пользователя до конца транзакции (как при подаче заявки): лимит не обойти. */
export async function lockUser(tx, userId) {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
}

export async function countUserSubscriptions(tx, userId) {
  const [row] = await tx
    .select({ total: count() })
    .from(subscriptions)
    .where(eq(subscriptions.userId, userId));
  return row?.total ?? 0;
}

export async function insertSubscription(tx, values) {
  const [row] = await tx.insert(subscriptions).values(values).returning({ id: subscriptions.id });
  if (!row) throw new Error('INSERT subscriptions не вернул строку');
  return row.id;
}

/** false - подписки нет или она чужая. */
export async function deleteSubscription(userId, subscriptionId) {
  const deleted = await db
    .delete(subscriptions)
    .where(and(eq(subscriptions.id, subscriptionId), eq(subscriptions.userId, userId)))
    .returning({ id: subscriptions.id });
  return deleted.length > 0;
}
