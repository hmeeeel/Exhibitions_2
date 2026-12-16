import {
  ERROR_CODES,
  MS_PER_MINUTE,
  RATE_LIMIT_MAX,
  RATE_LIMIT_WINDOW_MINUTES,
  UPLOAD_RATE_LIMIT_MAX,
} from '@app/shared';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import { AppError } from '../AppError.js';
import { sendError } from '../errorHandler.js';

function createLimiter(keyGenerator, options = {}) {
  return rateLimit({
    windowMs: RATE_LIMIT_WINDOW_MINUTES * MS_PER_MINUTE,
    limit: RATE_LIMIT_MAX,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator,
    handler: (req, res) => sendError(req, res, new AppError(429, ERROR_CODES.TOO_MANY_REQUESTS)),
    ...options,
  });
}

const byIp = (req) => ipKeyGenerator(req.ip ?? '');

const byIpAndEmail = (req) => {
  const email = req.body?.email;
  return `${byIp(req)}:${String(email ?? '')
    .trim()
    .toLowerCase()}`;
};

const byUser = (req) => `user:${req.user?.id ?? byIp(req)}`;

/** Вход: считаются только НЕУДАЧНЫЕ попытки на пару IP + email. */
export const loginLimiter = createLimiter(byIpAndEmail, {
  skipSuccessfulRequests: true,
});

export async function resetLoginAttempts(req) {
  await loginLimiter.resetKey(byIpAndEmail(req));
}

export const registerLimiter = createLimiter(byIp);
export const forgotPasswordLimiter = createLimiter(byIpAndEmail);
export const resetPasswordLimiter = createLimiter(byIp);
export const resendVerificationLimiter = createLimiter(byUser);
export const submissionLimiter = createLimiter(byUser);

export const uploadLimiter = createLimiter(byUser, {
  limit: UPLOAD_RATE_LIMIT_MAX,
});

export const passwordChangeLimiter = createLimiter(byUser, {
  skip: (req) => !req.body?.newPassword,
});
