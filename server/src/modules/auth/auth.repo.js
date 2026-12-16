import { and, eq, gt, isNull, sql } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { refreshTokens, users } from '../../db/schema.js';

/** Строка таблицы users целиком (вместе с хешем пароля). */

export async function findUserById(userId, executor = db) {
  const [user] = await executor.select().from(users).where(eq(users.id, userId));
  return user;
}

export async function findUserByEmail(email) {
  const [user] = await db.select().from(users).where(eq(users.email, email));
  return user;
}

/**
 * Читает пользователя и блокирует его строку до конца транзакции (SELECT ... FOR UPDATE).
 * Два одновременных сброса пароля по одной ссылке выполнятся по очереди, и второй увидит
 * уже изменённый password_changed_at.
 */
export async function findUserByIdForUpdate(tx, userId) {
  const [user] = await tx.select().from(users).where(eq(users.id, userId)).for('update');
  return user;
}

export async function insertUser(values) {
  const [user] = await db.insert(users).values(values).returning();
  if (!user) throw new Error('INSERT users не вернул строку');
  return user;
}

/** Ставит email_verified_at, только если адрес ещё не подтверждён (повторный вызов ничего не меняет). */
export async function markEmailVerified(userId) {
  await db
    .update(users)
    .set({ emailVerifiedAt: sql`now()` })
    .where(and(eq(users.id, userId), isNull(users.emailVerifiedAt)));
}

/**
 * Новый пароль. password_changed_at = now(): access-токены, выпущенные раньше, перестают
 * приниматься, а ссылка сброса пароля со старой «версией пароля» - подходить.
 * now() в транзакции - момент её начала, то есть заведомо раньше выпуска новой сессии.
 */
export async function updatePassword(executor, userId, passwordHash) {
  await executor
    .update(users)
    .set({ passwordHash, passwordChangedAt: sql`now()` })
    .where(eq(users.id, userId));
}

// ----- Refresh-токены -----

export async function insertRefreshToken(executor, values) {
  await executor.insert(refreshTokens).values(values);
}

/** Токен по хешу вместе с владельцем. Удалённый пользователь удаляет и свои токены (ON DELETE CASCADE). */
export async function findRefreshTokenWithUser(tokenHash) {
  const [found] = await db
    .select({ token: refreshTokens, user: users })
    .from(refreshTokens)
    .innerJoin(users, eq(users.id, refreshTokens.userId))
    .where(eq(refreshTokens.tokenHash, tokenHash));
  return found;
}

export async function findRefreshToken(tokenHash) {
  const [token] = await db
    .select()
    .from(refreshTokens)
    .where(eq(refreshTokens.tokenHash, tokenHash));
  return token;
}

/**
 * Отзывает один токен, если он ещё не отозван.
 * Возвращает false, если токен уже успел отозвать другой запрос (условие revoked_at IS NULL
 * проверяется в самом UPDATE, поэтому две одновременные ротации не пройдут обе).
 */
export async function revokeRefreshToken(tx, tokenId) {
  const revoked = await tx
    .update(refreshTokens)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(refreshTokens.id, tokenId), isNull(refreshTokens.revokedAt)))
    .returning({ id: refreshTokens.id });
  return revoked.length > 0;
}

/** true - в цепочке есть действующий токен (не отозван и не просрочен). */
export async function hasActiveTokenInFamily(familyId) {
  const [active] = await db
    .select({ id: refreshTokens.id })
    .from(refreshTokens)
    .where(
      and(
        eq(refreshTokens.familyId, familyId),
        isNull(refreshTokens.revokedAt),
        gt(refreshTokens.expiresAt, sql`now()`),
      ),
    )
    .limit(1);
  return active !== undefined;
}

/** Отзывает всю цепочку ротации (все токены одного входа). */
export async function revokeTokenFamily(familyId) {
  await db
    .update(refreshTokens)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(refreshTokens.familyId, familyId), isNull(refreshTokens.revokedAt)));
}

/** Отзывает все токены пользователя (смена и сброс пароля, блокировка). */
export async function revokeAllUserTokens(executor, userId) {
  await executor
    .update(refreshTokens)
    .set({ revokedAt: sql`now()` })
    .where(and(eq(refreshTokens.userId, userId), isNull(refreshTokens.revokedAt)));
}
