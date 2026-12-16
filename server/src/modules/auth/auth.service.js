import { randomUUID } from 'node:crypto';
import {
  ERROR_CODES,
  LIVE_SCOPES,
  MS_PER_DAY,
  MS_PER_SECOND,
  PAGE_ROUTES,
  REFRESH_RACE_SECONDS,
  REFRESH_TTL_DAYS,
  VALIDATION_MESSAGES,
} from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { logger } from '../../common/logger.js';
import { config } from '../../config.js';
import { db } from '../../db/client.js';
import { mailer } from '../../mail/mailer.js';
import { resetPasswordMail, verificationMail } from '../../mail/templates.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as authRepo from './auth.repo.js';
import { hashPassword, imitatePasswordCheck, verifyPassword } from './password.js';
import {
  createRefreshToken,
  getPasswordVersion,
  hashToken,
  readAccessToken,
  readResetPasswordToken,
  readVerifyEmailToken,
  signAccessToken,
  signResetPasswordToken,
  signVerifyEmailToken,
} from './tokens.js';

function unauthorized() {
  return new AppError(401, ERROR_CODES.UNAUTHORIZED);
}

export function toUserDto(user) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    emailVerifiedAt: user.emailVerifiedAt?.toISOString() ?? null,
  };
}

function toAuthUser(user) {
  const { passwordHash: _passwordHash, ...authUser } = user;
  return authUser;
}

export async function getUser(userId) {
  const user = await authRepo.findUserById(userId);
  if (!user) throw unauthorized();
  return toUserDto(user);
}

/**
 * Выпускает пару токенов. Новый вход - новая цепочка (familyId); при ротации refresh-токена
 * передаётся familyId старого токена, чтобы при краже можно было отозвать всю цепочку.
 */
export async function createSession(executor, userId, familyId = randomUUID()) {
  const { token, tokenHash } = createRefreshToken();
  await authRepo.insertRefreshToken(executor, {
    userId,
    tokenHash,
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * MS_PER_DAY),
  });
  return { accessToken: signAccessToken(userId), refreshToken: token };
}

/**
 * Проверка access-токена из cookie - общая для authRequired, authOptional и (позже) WebSocket.
 * null - токена нет, он поддельный или просрочен, пользователь удалён или заблокирован,
 * или токен выпущен до последней смены пароля.
 */
export async function authenticateAccessToken(token) {
  if (typeof token !== 'string' || token === '') return null;
  const payload = readAccessToken(token);
  if (!payload) return null;

  const user = await authRepo.findUserById(payload.userId);
  if (!user || user.isBlocked) return null;

  // iat в JWT - в секундах, поэтому момент смены пароля тоже переводим в секунды (с округлением вниз).
  if (user.passwordChangedAt) {
    const passwordChangedAtSeconds = Math.floor(user.passwordChangedAt.getTime() / MS_PER_SECOND);
    if (payload.issuedAt < passwordChangedAtSeconds) return null;
  }
  return toAuthUser(user);
}

/** Ссылка на страницу клиента с токеном: CLIENT_URL/verify-email?token=... */
function buildClientLink(pagePath, token) {
  const url = new URL(pagePath, config.CLIENT_URL);
  url.searchParams.set('token', token);
  return url.toString();
}

/**
 * Отправка письма «без ожидания»: ответ пользователю не ждёт SMTP-сервер,
 * а ошибка отправки не ломает запрос - только записывается в журнал
 */
function sendMailInBackground(message, event) {
  mailer.send(message).catch((error) => {
    logger.error({ err: error, event, to: message.to }, 'Не удалось отправить письмо');
  });
}

function buildVerificationMessage(user) {
  const link = buildClientLink(PAGE_ROUTES.VERIFY_EMAIL, signVerifyEmailToken(user));
  return { to: user.email, ...verificationMail(user.name, link) };
}

export async function register(input) {
  const user = await authRepo.insertUser({
    email: input.email,
    name: input.name,
    passwordHash: await hashPassword(input.password),
  });
  sendMailInBackground(buildVerificationMessage(user), 'mail.verification');
  const session = await createSession(db, user.id);
  publishChange('admins', [LIVE_SCOPES.ADMIN_USERS, LIVE_SCOPES.ADMIN_STATS]);
  return { user: toUserDto(user), session };
}

export async function login(input) {
  const user = await authRepo.findUserByEmail(input.email);
  if (!user) {
    await imitatePasswordCheck(input.password);
    throw new AppError(401, ERROR_CODES.INVALID_CREDENTIALS);
  }
  // Неизвестный email и неверный пароль дают ОДИНАКОВЫЙ ответ: нельзя узнать, есть ли адрес.
  if (!(await verifyPassword(input.password, user.passwordHash))) {
    throw new AppError(401, ERROR_CODES.INVALID_CREDENTIALS);
  }
  // Блокировка проверяется только после пароля: иначе ответ раскрывал бы заблокированные адреса.
  if (user.isBlocked) throw new AppError(403, ERROR_CODES.USER_BLOCKED);

  const session = await createSession(db, user.id);
  return { user: toUserDto(user), session };
}

export async function refreshSession(refreshToken) {
  if (typeof refreshToken !== 'string' || refreshToken === '') throw unauthorized();

  const found = await authRepo.findRefreshTokenWithUser(hashToken(refreshToken));
  if (!found) throw unauthorized();
  const { token, user } = found;
  if (token.expiresAt <= new Date() || user.isBlocked) throw unauthorized();

  if (token.revokedAt) {
    const revokedAgoMs = Date.now() - token.revokedAt.getTime();
    if (revokedAgoMs < REFRESH_RACE_SECONDS * MS_PER_SECOND) {
      if (await authRepo.hasActiveTokenInFamily(token.familyId)) {
        throw new AppError(401, ERROR_CODES.REFRESH_RACE);
      }
      throw unauthorized();
    }
    await authRepo.revokeTokenFamily(token.familyId);
    logger.warn(
      {
        event: 'auth.refresh_reuse',
        userId: user.id,
        familyId: token.familyId,
      },
      'Повторное использование отозванного refresh-токена: цепочка отозвана',
    );
    throw unauthorized();
  }

  const session = await db.transaction(async (tx) => {
    const isRevokedNow = await authRepo.revokeRefreshToken(tx, token.id);
    // Между чтением и UPDATE этот же токен успел обновить другой запрос - та же «гонка вкладок».
    if (!isRevokedNow) throw new AppError(401, ERROR_CODES.REFRESH_RACE);
    return createSession(tx, user.id, token.familyId);
  });
  return { user: toUserDto(user), session };
}

/** Выход: отзыв цепочки текущего токена. Без токена или с неизвестным токеном - тоже успех (идемпотентно). */
export async function logout(refreshToken) {
  if (typeof refreshToken !== 'string' || refreshToken === '') return;
  const token = await authRepo.findRefreshToken(hashToken(refreshToken));
  if (token) await authRepo.revokeTokenFamily(token.familyId);
}

/** Повторный вызов с той же ссылкой безопасен: дата подтверждения не перезаписывается. */
export async function verifyEmail(token) {
  const payload = readVerifyEmailToken(token);
  if (!payload) throw new AppError(400, ERROR_CODES.INVALID_TOKEN);

  const user = await authRepo.findUserById(payload.userId);
  // Адрес в токене должен совпадать с текущим адресом пользователя.
  if (!user || user.email !== payload.email) throw new AppError(400, ERROR_CODES.INVALID_TOKEN);

  await authRepo.markEmailVerified(user.id);
  // Вкладки, где пользователь видит «подтвердите адрес», обновятся сами.
  publishChange({ userId: user.id }, [LIVE_SCOPES.ME]);
  publishChange('admins', [LIVE_SCOPES.ADMIN_USERS]);
}

/** Здесь письмо отправляется с ожиданием: пользователь сам попросил его и должен узнать об ошибке. */
export async function resendVerification(user) {
  if (user.emailVerifiedAt) throw new AppError(409, ERROR_CODES.ALREADY_VERIFIED);
  await mailer.send(buildVerificationMessage(user));
}

/**
 * Записывает новый хеш пароля и отзывает все refresh-токены пользователя.
 * Вызывается внутри транзакции: при сбросе пароля и при смене пароля в профиле.
 */
export async function applyNewPassword(tx, userId, passwordHash) {
  await authRepo.updatePassword(tx, userId, passwordHash);
  await authRepo.revokeAllUserTokens(tx, userId);
}

/** Выход на всех устройствах: отзыв всех refresh-токенов (блокировка пользователя администратором). */
export function revokeAllSessions(executor, userId) {
  return authRepo.revokeAllUserTokens(executor, userId);
}

/**
 * Запрос ссылки для сброса пароля. Ответ всегда одинаковый (контроллер отвечает 204),
 * поэтому по нему нельзя узнать, зарегистрирован ли адрес. Письмо отправляется без ожидания -
 * иначе по времени ответа тоже можно было бы это узнать.
 */
export async function forgotPassword(input) {
  const user = await authRepo.findUserByEmail(input.email);
  if (!user || user.isBlocked) return;

  const link = buildClientLink(PAGE_ROUTES.RESET_PASSWORD, signResetPasswordToken(user));
  sendMailInBackground({ to: user.email, ...resetPasswordMail(user.name, link) }, 'mail.reset');
}

/**
 * Новый пароль по ссылке из письма. Ссылка одноразовая: «версия пароля» в токене должна совпасть
 * с текущим password_changed_at. После сброса версия меняется, и та же ссылка уже не подходит.
 */
export async function resetPassword(input) {
  const payload = readResetPasswordToken(input.token);
  if (!payload) throw new AppError(400, ERROR_CODES.INVALID_RESET_TOKEN);

  // Хеш считается до транзакции: bcrypt медленный, а транзакция держит блокировку строки.
  const passwordHash = await hashPassword(input.newPassword);

  await db.transaction(async (tx) => {
    const user = await authRepo.findUserByIdForUpdate(tx, payload.userId);
    const isTokenCurrent =
      user !== undefined && !user.isBlocked && getPasswordVersion(user) === payload.passwordVersion;
    if (!isTokenCurrent) throw new AppError(400, ERROR_CODES.INVALID_RESET_TOKEN);
    await applyNewPassword(tx, user.id, passwordHash);
  });
}

/**
 * Проверка текущего пароля при смене пароля в профиле.
 * Ошибка привязана к полю currentPassword, чтобы клиент показал её под этим полем.
 */
export async function checkCurrentPassword(userId, password) {
  const user = await authRepo.findUserById(userId);
  if (!user) throw unauthorized();
  if (await verifyPassword(password, user.passwordHash)) return;
  throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, [
    {
      field: 'currentPassword',
      message: VALIDATION_MESSAGES.wrongCurrentPassword,
    },
  ]);
}
