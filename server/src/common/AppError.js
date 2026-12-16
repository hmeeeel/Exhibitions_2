import { ERROR_MESSAGES } from '@app/shared';

/**
 * Ожидаемая ошибка приложения: известны HTTP-статус и код из ERROR_CODES.
 * Сервисы бросают её (throw new AppError(404, ERROR_CODES.NOT_FOUND)),
 * а errorHandler превращает в ответ { error: { code, message, details, requestId } }.
 * Сообщение для пользователя берётся из ERROR_MESSAGES - по коду, а не передаётся вручную.
 */
export class AppError extends Error {
  constructor(status, code, details) {
    super(ERROR_MESSAGES[code]);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}
