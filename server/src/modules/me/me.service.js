import { LIVE_SCOPES } from '@app/shared';
import { db } from '../../db/client.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as authService from '../auth/auth.service.js';
import { hashPassword } from '../auth/password.js';
import * as meRepo from './me.repo.js';

/** session - новая пара токенов, если пароль сменён (иначе null: cookie остаются прежними). */

/**
 * При смене пароля в ОДНОЙ транзакции: новое имя (если есть), новый хеш и password_changed_at,
 * отзыв всех refresh-токенов (выход на всех устройствах) и новая сессия для текущего устройства.
 * Если что-то не получится, не изменится ничего
 */
export async function updateProfile(user, input) {
  const { name, currentPassword, newPassword } = input;

  // Схема гарантирует: newPassword приходит только вместе с currentPassword.
  let passwordHash = null;
  if (newPassword && currentPassword) {
    await authService.checkCurrentPassword(user.id, currentPassword);
    passwordHash = await hashPassword(newPassword);
  }

  const session = await db.transaction(async (tx) => {
    if (name) await meRepo.updateUserName(tx, user.id, name);
    if (!passwordHash) return null;
    await authService.applyNewPassword(tx, user.id, passwordHash);
    return authService.createSession(tx, user.id);
  });

  publishChange({ userId: user.id }, [LIVE_SCOPES.ME]);
  publishChange('admins', [LIVE_SCOPES.ADMIN_USERS]);
  return { user: await authService.getUser(user.id), session };
}
