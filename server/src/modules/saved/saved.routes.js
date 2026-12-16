import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { validate } from '../../common/middleware/validate.js';
import * as savedController from './saved.controller.js';
import { addSavedSchemas, listSavedSchemas, removeSavedSchemas } from './saved.schema.js';

const ROUTES = API_ROUTES.ME;

export const savedRouter = Router();

savedRouter.get(ROUTES.SAVED, authRequired, validate(listSavedSchemas), savedController.list);
savedRouter.post(ROUTES.SAVED, authRequired, validate(addSavedSchemas), savedController.add);
savedRouter.delete(
  ROUTES.SAVED_ITEM,
  authRequired,
  validate(removeSavedSchemas),
  savedController.remove,
);
