import { API_ROUTES, ERROR_CODES } from '@app/shared';
import { ApiError, request } from './http';

/**
 * Текущий пользователь или null для гостя.
 * Сессия истекла при запуске - это не ошибка, а гость, поэтому сообщение «Сессия истекла» не нужно.
 */
export async function fetchCurrentUser() {
  try {
    const { user } = await request('GET', API_ROUTES.AUTH.ME, undefined, {
      notifySessionExpired: false,
    });
    return user;
  } catch (error) {
    if (error instanceof ApiError && error.code === ERROR_CODES.UNAUTHORIZED) return null;
    throw error;
  }
}

export async function login(input) {
  const { user } = await request('POST', API_ROUTES.AUTH.LOGIN, input);
  return user;
}

export async function register(input) {
  const { user } = await request('POST', API_ROUTES.AUTH.REGISTER, input);
  return user;
}

export function logout() {
  return request('POST', API_ROUTES.AUTH.LOGOUT);
}

export function verifyEmail(input) {
  return request('POST', API_ROUTES.AUTH.VERIFY_EMAIL, input);
}

export function resendVerification() {
  return request('POST', API_ROUTES.AUTH.RESEND_VERIFICATION);
}

export function forgotPassword(input) {
  return request('POST', API_ROUTES.AUTH.FORGOT_PASSWORD, input);
}

export function resetPassword(input) {
  return request('POST', API_ROUTES.AUTH.RESET_PASSWORD, input);
}

export async function updateProfile(input) {
  const { user } = await request('PATCH', API_ROUTES.ME.PROFILE, input);
  return user;
}
