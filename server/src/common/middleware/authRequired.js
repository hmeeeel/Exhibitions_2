import { COOKIE_NAMES, ERROR_CODES } from '@app/shared';
import { authenticateAccessToken } from '../../modules/auth/auth.service.js';
import { AppError } from '../AppError.js';

/**
 * Читает cookie access_token, проверяет JWT (только HS256) и при КАЖДОМ запросе загружает
 * пользователя из БД: так блокировка и смена пароля действуют сразу, а не через 15 минут.
 */
export const authRequired = async (req, _res, next) => {
  const user = await authenticateAccessToken(req.cookies?.[COOKIE_NAMES.access]);
  if (!user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED);
  req.user = user;
  next();
};

/**
 * Пользователь текущего запроса в контроллере маршрута с authRequired.
 * Вместо «req.user!» (запрещено правилами Biome): если middleware забыли подключить, будет 401, а не падение.
 */
export function getAuthUser(req) {
  if (!req.user) throw new AppError(401, ERROR_CODES.UNAUTHORIZED);
  return req.user;
}
