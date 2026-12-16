import { API_ROUTES } from '@app/shared';
import { Router } from 'express';
import { authRequired } from '../../common/middleware/authRequired.js';
import {
  forgotPasswordLimiter,
  loginLimiter,
  registerLimiter,
  resendVerificationLimiter,
  resetPasswordLimiter,
} from '../../common/middleware/rateLimit.js';
import { validate } from '../../common/middleware/validate.js';
import * as authController from './auth.controller.js';
import {
  forgotPasswordSchemas,
  loginSchemas,
  registerSchemas,
  resetPasswordSchemas,
  verifyEmailSchemas,
} from './auth.schema.js';

const ROUTES = API_ROUTES.AUTH;

export const authRouter = Router();

authRouter.post(
  ROUTES.REGISTER,
  registerLimiter,
  validate(registerSchemas),
  authController.register,
);
authRouter.post(ROUTES.LOGIN, loginLimiter, validate(loginSchemas), authController.login);
authRouter.post(ROUTES.REFRESH, authController.refresh);
authRouter.post(ROUTES.LOGOUT, authController.logout);
authRouter.get(ROUTES.ME, authRequired, authController.me);
authRouter.post(ROUTES.VERIFY_EMAIL, validate(verifyEmailSchemas), authController.verifyEmail);

// Ограничитель после authRequired: он считает запросы конкретного пользователя.
authRouter.post(
  ROUTES.RESEND_VERIFICATION,
  authRequired,
  resendVerificationLimiter,
  authController.resendVerification,
);
authRouter.post(
  ROUTES.FORGOT_PASSWORD,
  forgotPasswordLimiter,
  validate(forgotPasswordSchemas),
  authController.forgotPassword,
);
authRouter.post(
  ROUTES.RESET_PASSWORD,
  resetPasswordLimiter,
  validate(resetPasswordSchemas),
  authController.resetPassword,
);
