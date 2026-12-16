// Ошибки форм: проверка значений общей zod-схемой и ошибки сервера (details в ответе 400).
import { ApiError } from '../api/http';
import { showApiError } from '../features/errors/showApiError';

/**
 * Ошибки полей по схеме из @app/shared - те же правила, что проверяет сервер.
 * Возвращает { email: 'Введите корректный email', ... }; пустой объект - ошибок нет.
 * Для каждого поля берётся первое сообщение. Используется в validate у useForm.
 */
export function schemaErrors(schema, data) {
  const result = schema.safeParse(data);
  if (result.success) return {};
  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path.map(String).join('.');
    errors[field] ??= issue.message;
  }
  return errors;
}

/**
 * Показывает ошибки сервера под полями: { field: 'email', message: '...' } - ошибка поля email.
 * Возвращает false, если ни одна ошибка не относится к полю (например, ошибка всего объекта, field = ''):
 * тогда вызывающий код показывает общее сообщение.
 */
export function applyServerErrors(form, details) {
  const fieldErrors = details.filter((detail) => detail.field !== '');
  if (fieldErrors.length === 0) return false;
  form.setErrors(Object.fromEntries(fieldErrors.map((detail) => [detail.field, detail.message])));
  return true;
}

/**
 * Общая реакция формы на ошибку отправки (Таблица 27): 400 с details - под полями,
 * всё остальное (409, 429, 403 EMAIL_NOT_VERIFIED, сеть) - всплывающим сообщением.
 */
export function showFormError(form, error) {
  if (error instanceof ApiError && applyServerErrors(form, error.details)) return;
  showApiError(error);
}
