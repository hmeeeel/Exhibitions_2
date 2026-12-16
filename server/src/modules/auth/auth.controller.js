import { COOKIE_NAMES, ERROR_CODES } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { getAuthUser } from '../../common/middleware/authRequired.js';
import { resetLoginAttempts } from '../../common/middleware/rateLimit.js';
import * as authService from './auth.service.js';
import { clearSessionCookies, setSessionCookies } from './cookies.js';

/** Refresh-токен из cookie. Значение присылает клиент, сервис сам проверит его. */
function readRefreshCookie(req) {
  return req.cookies?.[COOKIE_NAMES.refresh];
}

export async function register(req, res) {
  const { body } = req.valid;
  const { user, session } = await authService.register(body);
  setSessionCookies(res, session);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const { body } = req.valid;
  const { user, session } = await authService.login(body);
  await resetLoginAttempts(req);
  setSessionCookies(res, session);
  res.json({ user });
}

export async function refresh(req, res) {
  try {
    const { user, session } = await authService.refreshSession(readRefreshCookie(req));
    setSessionCookies(res, session);
    res.json({ user });
  } catch (error) {
    // При UNAUTHORIZED сессии больше нет - удаляем cookie. При REFRESH_RACE cookie не трогаем:
    // их уже заменил параллельный запрос другой вкладки, и они действительны.
    if (error instanceof AppError && error.code === ERROR_CODES.UNAUTHORIZED) {
      clearSessionCookies(res);
    }
    throw error;
  }
}

export async function logout(req, res) {
  await authService.logout(readRefreshCookie(req));
  clearSessionCookies(res);
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: authService.toUserDto(getAuthUser(req)) });
}

export async function verifyEmail(req, res) {
  const { body } = req.valid;
  await authService.verifyEmail(body.token);
  res.status(204).end();
}

export async function resendVerification(req, res) {
  await authService.resendVerification(getAuthUser(req));
  res.status(204).end();
}

export async function forgotPassword(req, res) {
  const { body } = req.valid;
  await authService.forgotPassword(body);
  res.status(204).end();
}

export async function resetPassword(req, res) {
  const { body } = req.valid;
  await authService.resetPassword(body);
  // Все сессии пользователя отозваны; удаляем cookie и в этом браузере - входить нужно заново.
  clearSessionCookies(res);
  res.status(204).end();
}
