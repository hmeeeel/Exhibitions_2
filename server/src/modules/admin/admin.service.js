import { ERROR_CODES, LIVE_SCOPES } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { makePage } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { disconnectUser, publishChange } from '../../ws/notificationHub.js';
import * as authService from '../auth/auth.service.js';
import * as exhibitionsService from '../exhibitions/exhibitions.service.js';
import * as submissionsService from '../submissions/submissions.service.js';
import * as adminRepo from './admin.repo.js';

function toAdminUserDto(row) {
  return {
    ...row,
    emailVerifiedAt: row.emailVerifiedAt?.toISOString() ?? null,
    createdAt: row.createdAt.toISOString(),
  };
}

function notFound() {
  return new AppError(404, ERROR_CODES.NOT_FOUND);
}

function ensureNotSelf(targetUserId, adminId) {
  if (targetUserId === adminId) throw new AppError(409, ERROR_CODES.CANNOT_MODIFY_SELF);
}

/** GET /api/admin/stats. Независимые запросы выполняются параллельно. */
export async function getStats() {
  const [pendingSubmissions, usersTotal, exhibitionStats] = await Promise.all([
    submissionsService.countPending(),
    adminRepo.countUsers(),
    exhibitionsService.getExhibitionStats(),
  ]);
  return { pendingSubmissions, usersTotal, ...exhibitionStats };
}

export async function listUsers(query) {
  const { items, total } = await adminRepo.findUsersPage(query.q, query.page, query.limit);
  return makePage(items.map(toAdminUserDto), total, query.page, query.limit);
}

/**
 * PATCH /api/admin/users/:id. При блокировке в той же транзакции отзываются все refresh-токены,
 * а после фиксации закрываются WebSocket-соединения пользователя. Access-токен перестанет
 * действовать сразу: authRequired проверяет is_blocked при каждом запросе.
 */
export async function updateUser(targetUserId, adminId, input) {
  ensureNotSelf(targetUserId, adminId);

  const found = await db.transaction(async (tx) => {
    const updated = await adminRepo.updateUser(tx, targetUserId, input);
    if (updated && input.isBlocked) await authService.revokeAllSessions(tx, targetUserId);
    return updated;
  });
  if (!found) throw notFound();
  publishChange('admins', [LIVE_SCOPES.ADMIN_USERS, LIVE_SCOPES.ADMIN_STATS]);

  // Сменилась роль - переподключаем: при новом рукопожатии соединение узнает роль
  // (администратор получает изменения админки), а клиент перечитает данные пользователя.
  if (input.isBlocked || input.role !== undefined) disconnectUser(targetUserId);

  const user = await adminRepo.findUserById(targetUserId);
  if (!user) throw notFound();
  return toAdminUserDto(user);
}

/** DELETE /api/admin/users/:id. Токены удалятся каскадно, соединения закрываются вручную. */
export async function deleteUser(targetUserId, adminId) {
  ensureNotSelf(targetUserId, adminId);
  const found = await adminRepo.deleteUser(targetUserId);
  if (!found) throw notFound();
  disconnectUser(targetUserId);
  // Заявки пользователя удалились каскадно.
  publishChange('admins', [
    LIVE_SCOPES.ADMIN_USERS,
    LIVE_SCOPES.ADMIN_STATS,
    LIVE_SCOPES.ADMIN_SUBMISSIONS,
  ]);
}
