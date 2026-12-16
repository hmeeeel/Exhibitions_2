import { z } from 'zod';
import {
  PAGE_DEFAULT,
  PAGE_SIZE_DEFAULT,
  PAGE_SIZE_MAX,
  VALIDATION_MESSAGES,
} from '../constants.js';

// Стандартные сообщения zod (неверный тип, слишком большое число и т. п.) - на русском
z.config(z.locales.ru());

// Обязательная строка с ограничением длины. Пробелы по краям отбрасываются
export function requiredText(rules) {
  // error в z.string срабатывает, когда значения нет (undefined или null после пустой строки)
  const text = z.string({ error: VALIDATION_MESSAGES.required }).trim();
  const withMin = rules.min
    ? text.min(rules.min, VALIDATION_MESSAGES.tooShort(rules.min))
    : text.min(1, VALIDATION_MESSAGES.required);
  return withMin.max(rules.max, VALIDATION_MESSAGES.tooLong(rules.max));
}

/**
 * Необязательная строка с ограничением длины. Пустая строка или одни пробелы означают
 * «не указано» и превращаются в null; если текст есть - действуют правила длины.
 */
export function optionalText(rules) {
  return z.preprocess(
    (value) => (typeof value === 'string' && value.trim() === '' ? null : value),
    requiredText(rules).nullish(),
  );
}

/**
 * Идентификатор записи (целое > 0).
 * z.coerce превращает строку в число: параметры пути и query всегда приходят строками,
 * а Select в форме клиента тоже отдаёт строку.
 */
export const idField = z.coerce
  .number({ error: VALIDATION_MESSAGES.choose })
  .int()
  .positive({ error: VALIDATION_MESSAGES.choose });

// Календарная дата строкой 'YYYY-MM-DD' (так её хранит и отдаёт БД, без часового пояса)
export const dateField = z.iso.date({ error: VALIDATION_MESSAGES.date });

/**
 * Логический параметр query: 'true' / 'false' (а также '1' / '0') - true / false.
 * Обычный z.coerce.boolean() не подходит: он считает строку 'false' истиной.
 */
export const queryBoolean = z.stringbool();

//Параметр пути :id
export const idParamsSchema = z.object({ id: idField });

// Параметры пагинации: page (с 1) и limit (1–PAGE_SIZE_MAX)
export const paginationShape = {
  page: z.coerce.number().int().min(1).default(PAGE_DEFAULT),
  limit: z.coerce.number().int().min(1).max(PAGE_SIZE_MAX).default(PAGE_SIZE_DEFAULT),
};

export const paginationQuerySchema = z.object(paginationShape);
