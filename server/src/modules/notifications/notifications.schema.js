import { idParamsSchema, notificationsQuerySchema } from '@app/shared';

export const listNotificationsSchemas = {
  query: notificationsQuerySchema,
};
export const markReadSchemas = { params: idParamsSchema };
