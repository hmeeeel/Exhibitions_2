import { ERROR_CODES } from '@app/shared';
import { AppError } from '../AppError.js';
import { getAuthUser } from './authRequired.js';

export const requireVerified = (req, _res, next) => {
  if (!getAuthUser(req).emailVerifiedAt) throw new AppError(403, ERROR_CODES.EMAIL_NOT_VERIFIED);
  next();
};
