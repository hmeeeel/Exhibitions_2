// Централизованный обработчик ошибок
// Приводит ЛЮБУЮ ошибку к единому формату { error: { code, message, details, requestId } }.
// Стек вызовов и текст SQL клиенту не отправляются - только в журнал.

import { ERROR_CODES } from '@app/shared';
import { ZodError } from 'zod';
import { AppError } from './AppError.js';
import { toAppErrorFromPg } from './pgErrors.js';

export function sendError(req, res, error) {
  const body = {
    error: {
      code: error.code,
      message: error.message,
      details: error.details,
      requestId: String(req.id),
    },
  };
  res.status(error.status).json(body);
}

/** Ошибки zod - список { field, message } для подсветки полей формы на клиенте. */
function zodIssuesToDetails(error) {
  return error.issues.map((issue) => ({
    // path - путь к полю: ['address'] - 'address'; ошибка всего объекта - пустая строка.
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

/**
 * Ошибки разбора тела запроса от express.json (пакет body-parser) имеют поле type:
 * 'entity.too.large' - тело больше MAX_BODY_SIZE, 'entity.parse.failed' - повреждённый JSON и т. п.
 */
function getBodyParserErrorType(error) {
  if (typeof error !== 'object' || error === null || !('type' in error)) return undefined;
  return typeof error.type === 'string' ? error.type : undefined;
}

/** Превращает любую ошибку в AppError; null - ошибка неизвестна (ответ 500). */
function toAppError(error) {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) {
    return new AppError(400, ERROR_CODES.VALIDATION_ERROR, zodIssuesToDetails(error));
  }

  const bodyParserType = getBodyParserErrorType(error);
  if (bodyParserType === 'entity.too.large') {
    return new AppError(413, ERROR_CODES.PAYLOAD_TOO_LARGE);
  }
  // Повреждённый JSON, неверная кодировка и прочие ошибки чтения тела - ошибка клиента.
  if (bodyParserType) return new AppError(400, ERROR_CODES.VALIDATION_ERROR);

  return toAppErrorFromPg(error);
}

export const errorHandler = (error, req, res, _next) => {
  const appError = toAppError(error);

  if (appError) {
    // 503 означает проблему с БД - её нужно заметить в журнале. Ошибки клиента (4xx) журнал не засоряют:
    // pino-http и так записывает каждый запрос со статусом.
    if (appError.status >= 500) req.log.error({ err: error }, 'Ошибка обработки запроса');
    sendError(req, res, appError);
    return;
  }

  req.log.error({ err: error }, 'Непредвиденная ошибка');
  sendError(req, res, new AppError(500, ERROR_CODES.INTERNAL_ERROR));
};
