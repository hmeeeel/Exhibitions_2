import { z } from 'zod';
import { FIELD_RULES, VALIDATION_MESSAGES } from '../constants.js';
import { requiredText } from './common.js';

// Email: без пробелов по краям и в нижнем регистре - так он хранится в БД (CHECK email = lower(email))
export const emailField = z
  .string({ error: VALIDATION_MESSAGES.required })
  .trim()
  .toLowerCase()
  .max(FIELD_RULES.email.max, VALIDATION_MESSAGES.tooLong(FIELD_RULES.email.max))
  .pipe(z.email(VALIDATION_MESSAGES.email));

// Новый пароль: пробелы не обрезаются - они могут быть частью пароля
export const newPasswordField = z
  .string({ error: VALIDATION_MESSAGES.required })
  .min(FIELD_RULES.password.min, VALIDATION_MESSAGES.tooShort(FIELD_RULES.password.min))
  .max(FIELD_RULES.password.max, VALIDATION_MESSAGES.tooLong(FIELD_RULES.password.max));

// Введённый пароль (вход, текущий пароль): длину не проверяем, только наличие
const enteredPasswordField = z
  .string({ error: VALIDATION_MESSAGES.required })
  .min(1, VALIDATION_MESSAGES.required)
  .max(FIELD_RULES.password.max, VALIDATION_MESSAGES.tooLong(FIELD_RULES.password.max));

const userNameField = requiredText(FIELD_RULES.userName);

// Токен из ссылки в письме (JWT); его подпись и срок проверяет сервер
const emailTokenField = z.string({ error: VALIDATION_MESSAGES.required }).min(1);

export const registerSchema = z.object({
  email: emailField,
  name: userNameField,
  password: newPasswordField,
});

export const loginSchema = z.object({
  email: emailField,
  password: enteredPasswordField,
});

export const verifyEmailSchema = z.object({
  token: emailTokenField,
});

export const forgotPasswordSchema = z.object({
  email: emailField,
});

export const resetPasswordSchema = z.object({
  token: emailTokenField,
  newPassword: newPasswordField,
});

/**
 * PATCH /api/me: имя и (или) смена пароля.
 * Для смены пароля нужны оба поля: текущий пароль и новый.
 */
export const updateProfileSchema = z
  .object({
    name: userNameField.nullish(),
    currentPassword: enteredPasswordField.nullish(),
    newPassword: newPasswordField.nullish(),
  })
  .refine((data) => Boolean(data.name || data.newPassword), {
    message: VALIDATION_MESSAGES.emptyPatch,
  })
  .refine((data) => Boolean(data.currentPassword) === Boolean(data.newPassword), {
    message: VALIDATION_MESSAGES.passwordPair,
    path: ['newPassword'],
  });
