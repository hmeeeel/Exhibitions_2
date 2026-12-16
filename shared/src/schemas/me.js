import { z } from 'zod';
import { VALIDATION_MESSAGES } from '../constants.js';
import { idField, paginationShape, queryBoolean } from './common.js';

//POST /api/me/saved
export const saveExhibitionSchema = z.object({
  exhibitionId: idField,
});

// DELETE /api/me/saved/:exhibitionId
export const savedItemParamsSchema = z.object({
  exhibitionId: idField,
});

// POST /api/me/subscriptions - категория и (или) город; пустое поле означает «любые»
export const createSubscriptionSchema = z
  .object({
    categoryId: idField.nullish(),
    cityId: idField.nullish(),
  })
  .refine((data) => data.categoryId != null || data.cityId != null, {
    message: VALIDATION_MESSAGES.subscriptionTarget,
    path: ['categoryId'],
  });

// GET /api/me/notifications
export const notificationsQuerySchema = z.object({
  ...paginationShape,
  unreadOnly: queryBoolean.default(false),
});
