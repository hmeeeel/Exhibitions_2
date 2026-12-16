// Выпуск и проверка токенов
//
// - access-токен - JWT { sub, iat, exp } на ACCESS_TTL_MINUTES, секрет JWT_ACCESS_SECRET;
// - refresh-токен - случайная строка; в БД хранится только её SHA-256;
// - токены из писем (подтверждение email, сброс пароля) - JWT с полем purpose, секрет JWT_EMAIL_SECRET.
//   Отдельный секрет нужен, чтобы токен из письма нельзя было использовать как access-токен и наоборот.
import { createHash, randomBytes } from 'node:crypto';
import {
  ACCESS_TTL_MINUTES,
  EMAIL_TOKEN_TTL_HOURS,
  JWT_ALGORITHM,
  REFRESH_TOKEN_BYTES,
  RESET_TOKEN_TTL_MINUTES,
  TOKEN_PURPOSE,
} from '@app/shared';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../../config.js';

const userIdClaim = z.coerce.number().int().positive();

const accessPayloadSchema = z.object({
  sub: userIdClaim,
  iat: z.number(),
});

const verifyEmailPayloadSchema = z.object({
  sub: userIdClaim,
  email: z.string(),
  purpose: z.literal(TOKEN_PURPOSE.VERIFY_EMAIL),
});

const resetPasswordPayloadSchema = z.object({
  sub: userIdClaim,
  purpose: z.literal(TOKEN_PURPOSE.RESET_PASSWORD),
  pwd: z.number(),
});

/**
 * Проверяет подпись и срок JWT и разбирает его содержимое схемой.
 * null - токен поддельный, просроченный или другого вида (например, другой purpose).
 * Алгоритм указан явно: без этого злоумышленник мог бы прислать токен с alg: 'none'.
 */
function readJwt(token, secret, schema) {
  try {
    const payload = jwt.verify(token, secret, { algorithms: [JWT_ALGORITHM] });
    const parsed = schema.safeParse(payload);
    return parsed.success ? parsed.data : null;
  } catch {
    // jwt.verify бросает исключение при неверной подписи, истёкшем сроке и повреждённом токене.
    return null;
  }
}

// ----- Access-токен -----

export function signAccessToken(userId) {
  return jwt.sign({}, config.JWT_ACCESS_SECRET, {
    algorithm: JWT_ALGORITHM,
    subject: String(userId),
    expiresIn: `${ACCESS_TTL_MINUTES}m`,
  });
}

/** issuedAt - момент выпуска в секундах (нужен для сравнения с password_changed_at). */
export function readAccessToken(token) {
  const payload = readJwt(token, config.JWT_ACCESS_SECRET, accessPayloadSchema);
  return payload ? { userId: payload.sub, issuedAt: payload.iat } : null;
}

// ----- Refresh-токен -----

/** SHA-256 в шестнадцатеричной записи (64 символа) - так токен хранится в refresh_tokens.token_hash. */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/** Новый refresh-токен: сам токен уходит в cookie, хеш - в БД. */
export function createRefreshToken() {
  const token = randomBytes(REFRESH_TOKEN_BYTES).toString('base64url');
  return { token, tokenHash: hashToken(token) };
}

export function signVerifyEmailToken(user) {
  return jwt.sign(
    { email: user.email, purpose: TOKEN_PURPOSE.VERIFY_EMAIL },
    config.JWT_EMAIL_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      subject: String(user.id),
      expiresIn: `${EMAIL_TOKEN_TTL_HOURS}h`,
    },
  );
}

export function readVerifyEmailToken(token) {
  const payload = readJwt(token, config.JWT_EMAIL_SECRET, verifyEmailPayloadSchema);
  return payload ? { userId: payload.sub, email: payload.email } : null;
}

// ----- Сброс пароля -----

/**
 * «Версия пароля» пользователя: момент последней смены в миллисекундах или 0.
 * Попадает в токен сброса; после смены пароля версия меняется, и старая ссылка перестаёт подходить
 */
export function getPasswordVersion(user) {
  return user.passwordChangedAt?.getTime() ?? 0;
}

export function signResetPasswordToken(user) {
  return jwt.sign(
    { purpose: TOKEN_PURPOSE.RESET_PASSWORD, pwd: getPasswordVersion(user) },
    config.JWT_EMAIL_SECRET,
    {
      algorithm: JWT_ALGORITHM,
      subject: String(user.id),
      expiresIn: `${RESET_TOKEN_TTL_MINUTES}m`,
    },
  );
}

export function readResetPasswordToken(token) {
  const payload = readJwt(token, config.JWT_EMAIL_SECRET, resetPasswordPayloadSchema);
  return payload ? { userId: payload.sub, passwordVersion: payload.pwd } : null;
}
