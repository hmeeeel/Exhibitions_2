import { SUBMISSION_STATUS } from '@app/shared';
import { and, asc, count, desc, eq, sql } from 'drizzle-orm';
import { toOffset } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { submissions, users } from '../../db/schema.js';

/** Автор заявки - только то, что нужно администратору. */
const authorColumns = { id: users.id, email: users.email, name: users.name };

// ===== Подача заявки =====

/**
 * Блокирует строку пользователя до конца транзакции (SELECT ... FOR UPDATE).
 * Две одновременные заявки одного пользователя выполнятся по очереди, и вторая увидит первую
 * при подсчёте - лимит MAX_PENDING_SUBMISSIONS не удастся обойти.
 */
export async function lockUser(tx, userId) {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for('update');
}

/** Число заявок пользователя на рассмотрении (частичный индекс idx_submissions_user_pending). */
export async function countPendingByUser(tx, userId) {
  const [row] = await tx
    .select({ total: count() })
    .from(submissions)
    .where(and(eq(submissions.userId, userId), eq(submissions.status, SUBMISSION_STATUS.PENDING)));
  return row?.total ?? 0;
}

export async function insertSubmission(tx, userId, data) {
  const [row] = await tx
    .insert(submissions)
    .values({ ...data, userId })
    .returning();
  if (!row) throw new Error('INSERT submissions не вернул строку');
  return row;
}

/** Заявки пользователя, сначала новые. */
export async function findUserSubmissionsPage(userId, page, limit) {
  const where = eq(submissions.userId, userId);
  const [items, [totalRow]] = await Promise.all([
    db
      .select()
      .from(submissions)
      .where(where)
      .orderBy(desc(submissions.createdAt), desc(submissions.id))
      .limit(limit)
      .offset(toOffset(page, limit)),
    db.select({ total: count() }).from(submissions).where(where),
  ]);
  return { items, total: totalRow?.total ?? 0 };
}

// ===== Модерация =====

/**
 * Заявки для администратора вместе с автором. status = undefined - все заявки.
 * Очередь «на рассмотрении» - старые первыми (кто раньше подал, того раньше рассмотрят),
 * остальные списки - новые первыми.
 */
export async function findAdminSubmissionsPage(status, page, limit) {
  const where = status ? eq(submissions.status, status) : undefined;
  const direction = status === SUBMISSION_STATUS.PENDING ? asc : desc;
  const [items, [totalRow]] = await Promise.all([
    db
      .select({ submission: submissions, author: authorColumns })
      .from(submissions)
      .innerJoin(users, eq(users.id, submissions.userId))
      .where(where)
      .orderBy(direction(submissions.createdAt), direction(submissions.id))
      .limit(limit)
      .offset(toOffset(page, limit)),
    db.select({ total: count() }).from(submissions).where(where),
  ]);
  return { items, total: totalRow?.total ?? 0 };
}

/** Заявка с автором. */
export async function findSubmissionWithAuthor(submissionId) {
  const [row] = await db
    .select({ submission: submissions, author: authorColumns })
    .from(submissions)
    .innerJoin(users, eq(users.id, submissions.userId))
    .where(eq(submissions.id, submissionId));
  return row;
}

/**
 * Заявка с блокировкой строки до конца транзакции: два администратора, одновременно нажавшие
 * «Одобрить», не опубликуют выставку дважды - второй увидит уже изменённый статус.
 */
export async function findSubmissionForUpdate(tx, submissionId) {
  const [row] = await tx
    .select()
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .for('update');
  return row;
}

export async function markApproved(tx, submissionId, adminId, exhibitionId) {
  await tx
    .update(submissions)
    .set({
      status: SUBMISSION_STATUS.APPROVED,
      reviewedBy: adminId,
      reviewedAt: sql`now()`,
      exhibitionId,
    })
    .where(eq(submissions.id, submissionId));
}

export async function markRejected(tx, submissionId, adminId, reason) {
  await tx
    .update(submissions)
    .set({
      status: SUBMISSION_STATUS.REJECTED,
      reviewedBy: adminId,
      reviewedAt: sql`now()`,
      rejectReason: reason,
    })
    .where(eq(submissions.id, submissionId));
}

/** Число заявок на рассмотрении у всех пользователей (сводка администратора). */
export async function countAllPending() {
  const [row] = await db
    .select({ total: count() })
    .from(submissions)
    .where(eq(submissions.status, SUBMISSION_STATUS.PENDING));
  return row?.total ?? 0;
}
