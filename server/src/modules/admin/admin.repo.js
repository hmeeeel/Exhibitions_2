import { count, desc, eq, ilike, or } from 'drizzle-orm';
import { containsPattern } from '../../common/escapeLike.js';
import { toOffset } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { users } from '../../db/schema.js';

const adminUserColumns = {
  id: users.id,
  email: users.email,
  name: users.name,
  role: users.role,
  emailVerifiedAt: users.emailVerifiedAt,
  isBlocked: users.isBlocked,
  createdAt: users.createdAt,
};

export async function findUsersPage(q, page, limit) {
  const where = q
    ? or(ilike(users.email, containsPattern(q)), ilike(users.name, containsPattern(q)))
    : undefined;
  const [items, [totalRow]] = await Promise.all([
    db
      .select(adminUserColumns)
      .from(users)
      .where(where)
      .orderBy(desc(users.createdAt), desc(users.id))
      .limit(limit)
      .offset(toOffset(page, limit)),
    db.select({ total: count() }).from(users).where(where),
  ]);
  return { items, total: totalRow?.total ?? 0 };
}

export async function findUserById(userId) {
  const [row] = await db.select(adminUserColumns).from(users).where(eq(users.id, userId));
  return row;
}

export async function updateUser(executor, userId, values) {
  const updated = await executor
    .update(users)
    .set(values)
    .where(eq(users.id, userId))
    .returning({ id: users.id });
  return updated.length > 0;
}

/**
 * Удаление пользователя. Каскадно удаляются его токены, заявки, список, подписки и уведомления;
 * в заявках, которые он рассматривал как администратор, reviewed_by станет NULL.
 * false - пользователя нет.
 */
export async function deleteUser(userId) {
  const deleted = await db.delete(users).where(eq(users.id, userId)).returning({ id: users.id });
  return deleted.length > 0;
}

export async function countUsers() {
  const [row] = await db.select({ total: count() }).from(users);
  return row?.total ?? 0;
}
