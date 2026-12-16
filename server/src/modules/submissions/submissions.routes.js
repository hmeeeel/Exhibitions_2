import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { submissionLimiter } from '../../common/middleware/rateLimit.js';
import { requireVerified } from '../../common/middleware/requireVerified.js';
import { validate } from '../../common/middleware/validate.js';
import * as submissionsController from './submissions.controller.js';
import { createSubmissionSchemas, mySubmissionsSchemas } from './submissions.schema.js';

export const submissionsRouter = Router();

submissionsRouter.post(
  API_ROUTES.SUBMISSIONS.CREATE,
  authRequired,
  requireVerified,
  submissionLimiter,
  validate(createSubmissionSchemas),
  submissionsController.create,
);
submissionsRouter.get(
  API_ROUTES.ME.SUBMISSIONS,
  authRequired,
  validate(mySubmissionsSchemas),
  submissionsController.listMine,
);
