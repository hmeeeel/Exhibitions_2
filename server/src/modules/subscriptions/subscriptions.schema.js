import { createSubscriptionSchema, idParamsSchema } from '@app/shared';

export const createSubscriptionSchemas = {
  body: createSubscriptionSchema,
};
export const deleteSubscriptionSchemas = { params: idParamsSchema };
