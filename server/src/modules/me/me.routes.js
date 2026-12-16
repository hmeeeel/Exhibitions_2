import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { passwordChangeLimiter } from '../../common/middleware/rateLimit.js';
import { validate } from '../../common/middleware/validate.js';
import * as meController from './me.controller.js';
import { updateProfileSchemas } from './me.schema.js';

export const meRouter = Router();

// Ограничитель после authRequired (считает запросы пользователя) и до validate.
meRouter.patch(
  API_ROUTES.ME.PROFILE,
  authRequired,
  passwordChangeLimiter,
  validate(updateProfileSchemas),
  meController.updateProfile,
);
