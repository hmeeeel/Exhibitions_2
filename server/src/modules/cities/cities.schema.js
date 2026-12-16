import { citiesQuerySchema, idParamsSchema } from '@app/shared';

export const listCitiesSchemas = { query: citiesQuerySchema };
export const getCitySchemas = { params: idParamsSchema };
