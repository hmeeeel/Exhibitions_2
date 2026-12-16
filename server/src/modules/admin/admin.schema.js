import {
  adminExhibitionsQuerySchema,
  adminSubmissionsQuerySchema,
  adminUsersQuerySchema,
  createExhibitionSchema,
  idParamsSchema,
  rejectSubmissionSchema,
  updateExhibitionSchema,
  updateUserSchema,
} from '@app/shared';

export const byIdSchemas = { params: idParamsSchema };

export const listSubmissionsSchemas = {
  query: adminSubmissionsQuerySchema,
};
export const rejectSubmissionSchemas = {
  params: idParamsSchema,
  body: rejectSubmissionSchema,
};

export const listExhibitionsSchemas = {
  query: adminExhibitionsQuerySchema,
};
export const createExhibitionSchemas = { body: createExhibitionSchema };
export const updateExhibitionSchemas = {
  params: idParamsSchema,
  body: updateExhibitionSchema,
};

export const listUsersSchemas = { query: adminUsersQuerySchema };
export const updateUserSchemas = {
  params: idParamsSchema,
  body: updateUserSchema,
};
