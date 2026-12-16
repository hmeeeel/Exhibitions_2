import { catalogQuerySchema, idParamsSchema, mapQuerySchema } from '@app/shared';

export const catalogSchemas = { query: catalogQuerySchema };
export const mapSchemas = { query: mapQuerySchema };
export const exhibitionSchemas = { params: idParamsSchema };
