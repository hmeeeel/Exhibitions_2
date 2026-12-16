// Перевод ошибок PostgreSQL в AppError

import { ERROR_CODES } from '@app/shared';
import { AppError } from './AppError.js';

// Нарушение уникальности - код ошибки по ИМЕНИ ограничения
const UNIQUE_CONSTRAINT_CODES = {
  users_email_key: ERROR_CODES.EMAIL_TAKEN,
  saved_exhibitions_pkey: ERROR_CODES.ALREADY_SAVED,
  subscriptions_unique_key: ERROR_CODES.ALREADY_SUBSCRIBED,
};

const UNIQUE_VIOLATION = '23505';
const INVALID_DATA_CODES = new Set([
  '23503', // нарушение внешнего ключа (например, нет такой категории)
  '23514', // нарушение CHECK
  '22P02', // неверный формат значения (например, текст вместо числа)
]);

const CONNECTION_CODES = new Set([
  '57P01',
  '57P02',
  '57P03',
  'ECONNREFUSED',
  'ECONNRESET',
  'ENOTFOUND',
  'ETIMEDOUT',
]);
const CONNECTION_CLASS_PREFIX = '08';

function isPgErrorLike(value) {
  return (
    typeof value === 'object' && value !== null && 'code' in value && typeof value.code === 'string'
  );
}

/**
 * Возвращает AppError для известной ошибки БД или null, если ошибка не из БД
 * (или неизвестна - тогда её обработает общий ответ 500).
 *
 * Drizzle оборачивает ошибку PostgreSQL в свою (DrizzleQueryError), а исходная ошибка лежит
 * в поле cause. Поэтому сначала берём error.cause, а если его нет - саму ошибку
 * (так приходят, например, ошибки подключения из пула).
 */
export function toAppErrorFromPg(error) {
  const cause = error instanceof Error && error.cause !== undefined ? error.cause : error;
  if (!isPgErrorLike(cause)) return null;

  if (cause.code === UNIQUE_VIOLATION) {
    const code = cause.constraint ? UNIQUE_CONSTRAINT_CODES[cause.constraint] : undefined;
    // Неизвестное ограничение уникальности - ошибка в коде приложения, пусть станет 500.
    return code ? new AppError(409, code) : null;
  }
  if (INVALID_DATA_CODES.has(cause.code)) {
    return new AppError(400, ERROR_CODES.VALIDATION_ERROR);
  }
  if (CONNECTION_CODES.has(cause.code) || cause.code.startsWith(CONNECTION_CLASS_PREFIX)) {
    return new AppError(503, ERROR_CODES.SERVICE_UNAVAILABLE);
  }
  return null;
}
