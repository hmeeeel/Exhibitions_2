import {
  ERROR_CODES,
  LIVE_SCOPES,
  MAX_PENDING_SUBMISSIONS,
  SUBMISSION_FILTER_ALL,
  SUBMISSION_STATUS,
  today,
  VALIDATION_MESSAGES,
} from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { makePage } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as exhibitionsService from '../exhibitions/exhibitions.service.js';
import * as submissionsRepo from './submissions.repo.js';

// ===== Преобразование строк БД в ответ API =====

/** Строка БД - объект ответа. Служебные поля (reviewedBy, updatedAt) наружу не отдаются. */
function toSubmissionDto(row) {
  return {
    id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    categoryId: row.categoryId,
    cityId: row.cityId,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    startDate: row.startDate,
    endDate: row.endDate,
    price: row.price,
    imageUrl: row.imageUrl,
    status: row.status,
    rejectReason: row.rejectReason,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    exhibitionId: row.exhibitionId,
    createdAt: row.createdAt.toISOString(),
  };
}

function toAdminSubmissionDto(row) {
  return { ...toSubmissionDto(row.submission), author: row.author };
}

/** Поля выставки из заявки - для публикации при одобрении. */
function toExhibitionData(row) {
  return {
    title: row.title,
    description: row.description,
    categoryId: row.categoryId,
    cityId: row.cityId,
    address: row.address,
    lat: row.lat,
    lng: row.lng,
    startDate: row.startDate,
    endDate: row.endDate,
    price: row.price,
    imageUrl: row.imageUrl,
  };
}

function notFound() {
  return new AppError(404, ERROR_CODES.NOT_FOUND);
}

// ===== Подача заявки =====

/**
 * Заявка подана или рассмотрена: таблица заявок и сводка - у администраторов,
 * «Мои заявки» - у автора (во всех его вкладках). Вызывать после фиксации транзакции.
 */
function publishSubmissionsChanged(authorId) {
  publishChange('admins', [LIVE_SCOPES.ADMIN_SUBMISSIONS, LIVE_SCOPES.ADMIN_STATS]);
  publishChange({ userId: authorId }, [LIVE_SCOPES.MY_SUBMISSIONS]);
}

/**
 * POST /api/submissions. В одной транзакции:
 * блокировка строки пользователя - подсчёт заявок на рассмотрении - вставка.
 */
export async function createSubmission(userId, data) {
  // Завершённую выставку предлагать бессмысленно (ТЗ п. 3.3.1). Проверка только в приложении:
  // в БД такого CHECK нет, потому что «сегодня» меняется, а CHECK должен быть всегда верен.
  if (data.endDate < today()) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, [
      { field: 'endDate', message: VALIDATION_MESSAGES.endDateInPast },
    ]);
  }

  const row = await db.transaction(async (tx) => {
    await submissionsRepo.lockUser(tx, userId);
    const pending = await submissionsRepo.countPendingByUser(tx, userId);
    if (pending >= MAX_PENDING_SUBMISSIONS) throw new AppError(409, ERROR_CODES.TOO_MANY_PENDING);
    // Несуществующие категория или город - ошибка внешнего ключа - 400 (pgErrors.ts).
    return submissionsRepo.insertSubmission(tx, userId, data);
  });
  publishSubmissionsChanged(userId);
  return toSubmissionDto(row);
}

/** GET /api/me/submissions - сначала новые. */
export async function listMySubmissions(userId, query) {
  const { items, total } = await submissionsRepo.findUserSubmissionsPage(
    userId,
    query.page,
    query.limit,
  );
  return makePage(items.map(toSubmissionDto), total, query.page, query.limit);
}

// ===== Модерация =====

export async function listForAdmin(query) {
  const status = query.status === SUBMISSION_FILTER_ALL ? undefined : query.status;
  const { items, total } = await submissionsRepo.findAdminSubmissionsPage(
    status,
    query.page,
    query.limit,
  );
  return makePage(items.map(toAdminSubmissionDto), total, query.page, query.limit);
}

export async function getForAdmin(submissionId) {
  const row = await submissionsRepo.findSubmissionWithAuthor(submissionId);
  if (!row) throw notFound();
  return toAdminSubmissionDto(row);
}

/**
 * Заявка на рассмотрении, заблокированная до конца транзакции.
 * Нет заявки - 404; уже одобрена или отклонена - 409 ALREADY_PROCESSED.
 */
async function lockPendingSubmission(tx, submissionId) {
  const submission = await submissionsRepo.findSubmissionForUpdate(tx, submissionId);
  if (!submission) throw notFound();
  if (submission.status !== SUBMISSION_STATUS.PENDING) {
    throw new AppError(409, ERROR_CODES.ALREADY_PROCESSED);
  }
  return submission;
}

/**
 * POST /api/admin/submissions/:id/approve (решение Р-6: логика в сервисе, не в функции БД).
 * В одной транзакции: заявка - публикация выставки и уведомлений - статус approved.
 * Уведомления уходят в WebSocket только после фиксации транзакции.
 */
export async function approveSubmission(submissionId, adminId) {
  const { published, authorId } = await db.transaction(async (tx) => {
    const submission = await lockPendingSubmission(tx, submissionId);
    const result = await exhibitionsService.publishExhibition(tx, toExhibitionData(submission));
    await submissionsRepo.markApproved(tx, submissionId, adminId, result.exhibitionId);
    return { published: result, authorId: submission.userId };
  });
  publishSubmissionsChanged(authorId);
  return exhibitionsService.notifyPublished(published);
}

/** POST /api/admin/submissions/:id/reject - с причиной. */
export async function rejectSubmission(submissionId, adminId, reason) {
  const authorId = await db.transaction(async (tx) => {
    const submission = await lockPendingSubmission(tx, submissionId);
    await submissionsRepo.markRejected(tx, submissionId, adminId, reason);
    return submission.userId;
  });
  publishSubmissionsChanged(authorId);
  return getForAdmin(submissionId);
}

export function countPending() {
  return submissionsRepo.countAllPending();
}
