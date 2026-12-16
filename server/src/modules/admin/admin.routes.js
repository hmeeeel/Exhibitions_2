import { API_ROUTES, ROLES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import { requireRole } from '../../common/middleware/requireRole.js';
import { validate } from '../../common/middleware/validate.js';
import * as adminController from './admin.controller.js';
import {
  byIdSchemas,
  createExhibitionSchemas,
  listExhibitionsSchemas,
  listSubmissionsSchemas,
  listUsersSchemas,
  rejectSubmissionSchemas,
  updateExhibitionSchemas,
  updateUserSchemas,
} from './admin.schema.js';

const ROUTES = API_ROUTES.ADMIN;

const adminOnly = [authRequired, requireRole(ROLES.ADMIN)];

export const adminRouter = Router();

adminRouter.get(ROUTES.STATS, adminOnly, adminController.getStats);

adminRouter.get(
  ROUTES.SUBMISSIONS,
  adminOnly,
  validate(listSubmissionsSchemas),
  adminController.listSubmissions,
);
adminRouter.get(ROUTES.SUBMISSION, adminOnly, validate(byIdSchemas), adminController.getSubmission);
adminRouter.post(
  ROUTES.SUBMISSION_APPROVE,
  adminOnly,
  validate(byIdSchemas),
  adminController.approveSubmission,
);
adminRouter.post(
  ROUTES.SUBMISSION_REJECT,
  adminOnly,
  validate(rejectSubmissionSchemas),
  adminController.rejectSubmission,
);

adminRouter.get(
  ROUTES.EXHIBITIONS,
  adminOnly,
  validate(listExhibitionsSchemas),
  adminController.listExhibitions,
);
adminRouter.post(
  ROUTES.EXHIBITIONS,
  adminOnly,
  validate(createExhibitionSchemas),
  adminController.createExhibition,
);
adminRouter.patch(
  ROUTES.EXHIBITION,
  adminOnly,
  validate(updateExhibitionSchemas),
  adminController.updateExhibition,
);
adminRouter.delete(
  ROUTES.EXHIBITION,
  adminOnly,
  validate(byIdSchemas),
  adminController.deleteExhibition,
);

adminRouter.get(ROUTES.USERS, adminOnly, validate(listUsersSchemas), adminController.listUsers);
adminRouter.patch(ROUTES.USER, adminOnly, validate(updateUserSchemas), adminController.updateUser);
adminRouter.delete(ROUTES.USER, adminOnly, validate(byIdSchemas), adminController.deleteUser);
