import { ERROR_CODES } from '@app/shared';
import { AppError } from '../AppError.js';
import { getAuthUser } from './authRequired.js';

export function requireRole(role) {
  return (req, _res, next) => {
    if (getAuthUser(req).role !== role) throw new AppError(403, ERROR_CODES.FORBIDDEN);
    next();
  };
}
