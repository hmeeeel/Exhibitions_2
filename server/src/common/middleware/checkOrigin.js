import { ERROR_CODES } from '@app/shared';
import { config } from '../../config.js';
import { AppError } from '../AppError.js';

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Защита от CSRF: запрос, изменяющий данные, принимается, только если заголовок Origin
 * входит в CLIENT_ORIGINS. Браузер всегда добавляет Origin к таким запросам и не даёт
 * странице его подделать. Запрос без Origin тоже отклоняется.
 */
export const checkOrigin = (req, _res, next) => {
  if (!UNSAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const origin = req.get('Origin');
  if (!origin || !config.CLIENT_ORIGINS.includes(origin)) {
    throw new AppError(403, ERROR_CODES.CSRF_REJECTED);
  }
  next();
};
