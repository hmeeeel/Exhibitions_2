import { paginationQuerySchema, savedItemParamsSchema, saveExhibitionSchema } from '@app/shared';

export const listSavedSchemas = { query: paginationQuerySchema };
export const addSavedSchemas = { body: saveExhibitionSchema };
export const removeSavedSchemas = { params: savedItemParamsSchema };
