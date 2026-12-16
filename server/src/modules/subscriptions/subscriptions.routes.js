import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { validate } from '../../common/middleware/validate.js';
import * as subscriptionsController from './subscriptions.controller.js';
import { createSubscriptionSchemas, deleteSubscriptionSchemas } from './subscriptions.schema.js';

const ROUTES = API_ROUTES.ME;

export const subscriptionsRouter = Router();

subscriptionsRouter.get(ROUTES.SUBSCRIPTIONS, authRequired, subscriptionsController.list);
subscriptionsRouter.post(
  ROUTES.SUBSCRIPTIONS,
  authRequired,
  validate(createSubscriptionSchemas),
  subscriptionsController.create,
);
subscriptionsRouter.delete(
  ROUTES.SUBSCRIPTION,
  authRequired,
  validate(deleteSubscriptionSchemas),
  subscriptionsController.remove,
);
