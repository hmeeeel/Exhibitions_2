import { z } from 'zod';
import {
  FIELD_RULES,
  ROLES,
  SUBMISSION_FILTER_ALL,
  SUBMISSION_STATUS,
  VALIDATION_MESSAGES,
} from '../constants.js';
import { paginationShape, requiredText } from './common.js';

const searchField = z.string().trim().max(FIELD_RULES.searchQuery.max).optional();

// GET /api/admin/submissions - по умолчанию очередь «на рассмотрении»
export const adminSubmissionsQuerySchema = z.object({
  status: z
    .enum([...Object.values(SUBMISSION_STATUS), SUBMISSION_FILTER_ALL])
    .default(SUBMISSION_STATUS.PENDING),
  ...paginationShape,
});

// POST /api/admin/submissions/:id/reject
export const rejectSubmissionSchema = z.object({
  reason: requiredText(FIELD_RULES.rejectReason),
});

// GET /api/admin/exhibitions - поиск по названию
export const adminExhibitionsQuerySchema = z.object({
  q: searchField,
  ...paginationShape,
});

// GET /api/admin/users - поиск по email и имени
export const adminUsersQuerySchema = z.object({
  q: searchField,
  ...paginationShape,
});

// PATCH /api/admin/users/:id - блокировка и (или) роль
export const updateUserSchema = z
  .object({
    isBlocked: z.boolean().optional(),
    role: z.enum(Object.values(ROLES)).optional(),
  })
  .refine((data) => data.isBlocked !== undefined || data.role !== undefined, {
    message: VALIDATION_MESSAGES.emptyPatch,
  });
