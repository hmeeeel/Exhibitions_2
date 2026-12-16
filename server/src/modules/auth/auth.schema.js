import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@app/shared';

export const registerSchemas = { body: registerSchema };
export const loginSchemas = { body: loginSchema };
export const verifyEmailSchemas = { body: verifyEmailSchema };
export const forgotPasswordSchemas = { body: forgotPasswordSchema };
export const resetPasswordSchemas = { body: resetPasswordSchema };
