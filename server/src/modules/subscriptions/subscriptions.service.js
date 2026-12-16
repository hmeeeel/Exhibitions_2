import { ERROR_CODES, LIVE_SCOPES, MAX_SUBSCRIPTIONS } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { db } from '../../db/client.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as subscriptionsRepo from './subscriptions.repo.js';

/** Плоская строка запроса - { id, category, city }, где null означает «любые». */
function toSubscriptionDto(row) {
  const category =
    row.categoryId !== null && row.categoryName !== null
      ? { id: row.categoryId, name: row.categoryName }
      : null;
  const city =
    row.cityId !== null && row.cityName !== null ? { id: row.cityId, name: row.cityName } : null;
  return { id: row.id, category, city };
}

export async function listSubscriptions(userId) {
  const rows = await subscriptionsRepo.findUserSubscriptions(userId);
  return rows.map(toSubscriptionDto);
}

/**
 * В одной транзакции: блокировка строки пользователя - проверка лимита MAX_SUBSCRIPTIONS - вставка.
 * Без блокировки два одновременных запроса могли бы оба пройти проверку и превысить лимит.
 */
export async function createSubscription(userId, input) {
  const row = await db.transaction(async (tx) => {
    await subscriptionsRepo.lockUser(tx, userId);
    const existing = await subscriptionsRepo.countUserSubscriptions(tx, userId);
    if (existing >= MAX_SUBSCRIPTIONS) throw new AppError(409, ERROR_CODES.SUBSCRIPTION_LIMIT);
    const id = await subscriptionsRepo.insertSubscription(tx, {
      userId,
      categoryId: input.categoryId ?? null,
      cityId: input.cityId ?? null,
    });
    return subscriptionsRepo.findSubscriptionById(tx, id);
  });
  if (!row) throw new Error('Созданная подписка не найдена');
  publishChange({ userId }, [LIVE_SCOPES.SUBSCRIPTIONS]);
  return toSubscriptionDto(row);
}

export async function deleteSubscription(userId, subscriptionId) {
  const found = await subscriptionsRepo.deleteSubscription(userId, subscriptionId);
  if (!found) throw new AppError(404, ERROR_CODES.NOT_FOUND);
  publishChange({ userId }, [LIVE_SCOPES.SUBSCRIPTIONS]);
}
