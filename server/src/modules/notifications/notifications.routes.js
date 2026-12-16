import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { validate } from '../../common/middleware/validate.js';
import * as notificationsController from './notifications.controller.js';
import { listNotificationsSchemas, markReadSchemas } from './notifications.schema.js';

const ROUTES = API_ROUTES.ME;

export const notificationsRouter = Router();

notificationsRouter.get(
  ROUTES.NOTIFICATIONS,
  authRequired,
  validate(listNotificationsSchemas),
  notificationsController.list,
);
// read-all подключается раньше :id/read - пути разные, но так порядок очевиден при чтении.
notificationsRouter.post(
  ROUTES.NOTIFICATIONS_READ_ALL,
  authRequired,
  notificationsController.markAllRead,
);
notificationsRouter.post(
  ROUTES.NOTIFICATION_READ,
  authRequired,
  validate(markReadSchemas),
  notificationsController.markRead,
);
