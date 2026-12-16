import {
  ACCESS_TTL_MINUTES,
  API_ROUTES,
  COOKIE_NAMES,
  MS_PER_DAY,
  MS_PER_MINUTE,
  REFRESH_TTL_DAYS,
} from '@app/shared';
import { config } from '../../config.js';

const ACCESS_COOKIE_PATH = '/';

const accessCookieOptions = {
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: 'lax',
  path: ACCESS_COOKIE_PATH,
};

const refreshCookieOptions = {
  httpOnly: true,
  secure: config.COOKIE_SECURE,
  sameSite: 'strict',
  path: API_ROUTES.AUTH.BASE,
};

/** Пара токенов одного входа. */

export function setSessionCookies(res, session) {
  res.cookie(COOKIE_NAMES.access, session.accessToken, {
    ...accessCookieOptions,
    maxAge: ACCESS_TTL_MINUTES * MS_PER_MINUTE, // maxAge в Express - в миллисекундах
  });
  res.cookie(COOKIE_NAMES.refresh, session.refreshToken, {
    ...refreshCookieOptions,
    maxAge: REFRESH_TTL_DAYS * MS_PER_DAY,
  });
}

export function clearSessionCookies(res) {
  res.clearCookie(COOKIE_NAMES.access, accessCookieOptions);
  res.clearCookie(COOKIE_NAMES.refresh, refreshCookieOptions);
}
