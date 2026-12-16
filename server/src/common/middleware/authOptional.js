import { COOKIE_NAMES } from '@app/shared';
import { authenticateAccessToken } from '../../modules/auth/auth.service.js';

export const authOptional = async (req, _res, next) => {
  const user = await authenticateAccessToken(req.cookies?.[COOKIE_NAMES.access]);
  req.user = user ?? undefined;
  next();
};
