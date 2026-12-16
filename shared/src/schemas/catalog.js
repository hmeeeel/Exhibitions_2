import { z } from 'zod';
import { EXHIBITION_SORT, FIELD_RULES, SORT_ORDER, VALIDATION_MESSAGES } from '../constants.js';
import { dateField, idField, paginationShape, queryBoolean } from './common.js';

// Фильтры каталога - общие для списка и карты (одни и те же выставки в обоих видах)
const catalogFiltersShape = {
  q: z.string().trim().max(FIELD_RULES.searchQuery.max).optional(),
  cityId: idField.optional(),
  categoryId: idField.optional(),
  dateFrom: dateField.optional(),
  dateTo: dateField.optional(),
  // По умолчанию завершённые выставки скрыты.
  includePast: queryBoolean.default(false),
  sort: z.enum(Object.values(EXHIBITION_SORT)).default(EXHIBITION_SORT.START_DATE),
  order: z.enum(Object.values(SORT_ORDER)).default(SORT_ORDER.ASC),
};

function isDateRangeValid(data) {
  if (!data.dateFrom || !data.dateTo) return true;
  return data.dateTo >= data.dateFrom;
}

const dateRangeRule = {
  message: VALIDATION_MESSAGES.datesOrder,
  path: ['dateTo'],
};

// GET /api/exhibitions
export const catalogQuerySchema = z
  .object({ ...catalogFiltersShape, ...paginationShape })
  .refine(isDateRangeValid, dateRangeRule);

// GET /api/exhibitions/map - те же фильтры, но без пагинации
export const mapQuerySchema = z.object(catalogFiltersShape).refine(isDateRangeValid, dateRangeRule);

// GET /api/cities - по умолчанию только города, в которых есть выставки
export const citiesQuerySchema = z.object({
  withExhibitions: queryBoolean.default(true),
});
