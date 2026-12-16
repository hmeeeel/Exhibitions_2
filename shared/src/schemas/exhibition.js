import { z } from 'zod';
import { FIELD_RULES, VALIDATION_MESSAGES } from '../constants.js';
import { dateField, idField, optionalText, requiredText } from './common.js';

function coordinateField(rules) {
  const message = VALIDATION_MESSAGES.range(rules.min, rules.max);
  return z.number().min(rules.min, message).max(rules.max, message);
}

// Набор полей выставки (Таблица 11). Необязательные поля допускают null - «не указано»
const exhibitionFields = z.object({
  title: requiredText(FIELD_RULES.title),

  // Описание необязательно (пожелание заказчика): null - «не указано».
  description: optionalText(FIELD_RULES.description),
  categoryId: idField,
  cityId: idField,

  // Площадка и адрес необязательны
  address: optionalText(FIELD_RULES.address),
  lat: coordinateField(FIELD_RULES.lat).nullish(),
  lng: coordinateField(FIELD_RULES.lng).nullish(),
  startDate: dateField,
  endDate: dateField,

  // 0 - бесплатно, null - стоимость не указана
  price: z.number().min(FIELD_RULES.price.min).max(FIELD_RULES.price.max).nullish(),
  imageUrl: z
    .url({ protocol: /^https?$/, error: VALIDATION_MESSAGES.url })
    .max(FIELD_RULES.imageUrl.max, VALIDATION_MESSAGES.tooLong(FIELD_RULES.imageUrl.max))
    .nullish(),
});

// Даты сравниваются как строки: формат 'YYYY-MM-DD' сортируется так же, как сами даты
function isDatesOrderValid(data) {
  if (!data.startDate || !data.endDate) return true;
  return data.endDate >= data.startDate;
}

// Координаты задаются только парой (как CHECK exhibitions_coords_pair в БД).
// undefined в PATCH означает «поле не меняется», поэтому проверяем, только если пришло хотя бы одно.
function isCoordsPairValid(data) {
  if (data.lat === undefined && data.lng === undefined) return true;
  return (data.lat == null) === (data.lng == null);
}

/**
 * Где проходит выставка: нужна площадка с адресом или точка на карте (можно и то и другое).
 * Как CHECK *_address_or_coords в БД.
 */
function isPlaceGiven(data) {
  return data.address != null || data.lat != null;
}

/**
 * То же для PATCH: проверяем, только если пришли и адрес, и координаты (форма администратора
 * присылает все поля). Если меняется что-то одно, правило проверит CHECK в БД.
 */
function isPlaceGivenInPatch(data) {
  if (data.address === undefined || data.lat === undefined) return true;
  return isPlaceGiven(data);
}

const datesOrderRule = {
  message: VALIDATION_MESSAGES.datesOrder,
  path: ['endDate'],
};
const placeRule = {
  message: VALIDATION_MESSAGES.addressOrPoint,
  path: ['address'],
};
const coordsPairRule = {
  message: VALIDATION_MESSAGES.coordsPair,
  path: ['lat'],
};

// POST /api/submissions - заявка пользователя
export const submissionSchema = exhibitionFields
  .refine(isDatesOrderValid, datesOrderRule)
  .refine(isCoordsPairValid, coordsPairRule)
  .refine(isPlaceGiven, placeRule);

// POST /api/admin/exhibitions - те же поля, что у заявки
export const createExhibitionSchema = submissionSchema;

// PATCH /api/admin/exhibitions/:id - любое непустое подмножество полей
export const updateExhibitionSchema = exhibitionFields
  .partial()
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: VALIDATION_MESSAGES.emptyPatch,
  })
  .refine(isDatesOrderValid, datesOrderRule)
  .refine(isCoordsPairValid, coordsPairRule)
  .refine(isPlaceGivenInPatch, placeRule);
