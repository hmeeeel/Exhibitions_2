// ВСЯ конфигурация сервера в одном файле (решение Р-16).
// Здесь только то, что отличается между компьютерами: секреты и адреса.
// Значения читаются из переменных окружения (файл server/.env) и проверяются zod при запуске:
// если чего-то не хватает, сервер не стартует и сразу сообщает, что исправить.
import { existsSync } from 'node:fs';
import { z } from 'zod';

// Команды pnpm (dev, db:migrate, скрипты) запускаются из папки server, поэтому путь относительный.
// Встроенная функция Node.js заменяет пакет dotenv. Уже заданные переменные окружения не перезаписываются.
const ENV_FILE = '.env';
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

// Секрет JWT короче 32 символов легко подобрать перебором.
const JWT_SECRET_MIN_LENGTH = 32;

const secret = z.string().min(JWT_SECRET_MIN_LENGTH, `не короче ${JWT_SECRET_MIN_LENGTH} символов`);

const configSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    DATABASE_URL: z.url(),
    DATABASE_URL_TEST: z.url().optional(),
    JWT_ACCESS_SECRET: secret,
    JWT_EMAIL_SECRET: secret,
    // Secure-cookie передаются только по HTTPS; при локальной разработке - false.
    COOKIE_SECURE: z.stringbool().default(false),
    // Список через запятую: 'http://localhost:5173,https://example.org' - ['http://localhost:5173', ...]
    CLIENT_ORIGINS: z
      .string()
      .transform((value) => value.split(',').map((origin) => origin.trim()))
      .pipe(z.array(z.url()).min(1)),
    CLIENT_URL: z.url(),
    MAIL_DRIVER: z.enum(['console', 'smtp']).default('console'),
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(587),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    SMTP_FROM: z.string().optional(),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    // Папка файлов журнала (относительно server/). Ротация по размеру - LOG_FILE_MAX_SIZE в constants.ts.
    LOG_DIR: z.string().default('logs'),
    // Папка загруженных изображений (относительно server/). Адрес файла строится от CLIENT_URL:
    // клиент и API работают на одном источнике (в разработке /api проксирует Vite).
    UPLOAD_DIR: z.string().default('uploads'),
    // Нужны только seed-скрипту; он сам проверяет, что они заданы.
    ADMIN_EMAIL: z.email().optional(),
    ADMIN_NAME: z.string().optional(),
    ADMIN_PASSWORD: z.string().optional(),
    // Нужен только скриптам сбора данных (политика Wikimedia и OpenStreetMap).
    DATA_USER_AGENT: z.string().optional(),
  })
  .refine((env) => env.MAIL_DRIVER !== 'smtp' || Boolean(env.SMTP_HOST), {
    message: 'при MAIL_DRIVER=smtp нужно задать SMTP_HOST',
    path: ['SMTP_HOST'],
  })
  .refine((env) => env.MAIL_DRIVER !== 'smtp' || Boolean(env.SMTP_FROM), {
    message: 'при MAIL_DRIVER=smtp нужно задать SMTP_FROM (адрес отправителя)',
    path: ['SMTP_FROM'],
  });

/**
 * Пустая строка в .env (например, «SMTP_HOST=») означает «не задано».
 * Без этого шага zod считал бы '' заданным значением и, например, ругался бы на неверный email.
 */
function withoutEmptyValues(env) {
  return Object.fromEntries(Object.entries(env).filter((entry) => Boolean(entry[1])));
}

function loadConfig() {
  const result = configSchema.safeParse(withoutEmptyValues(process.env));
  if (result.success) return result.data;

  const problems = result.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  throw new Error(`Неверная конфигурация (server/.env, образец - .env.example):\n${problems}`);
}

export const config = loadConfig();

export const isProduction = config.NODE_ENV === 'production';

/**
 * Значение необязательного параметра, без которого конкретный скрипт работать не может.
 * Пример: requireConfigValue('DATA_USER_AGENT') в скрипте импорта городов.
 */
export function requireConfigValue(key) {
  const value = config[key];
  if (value === undefined || value === null) {
    throw new Error(`Задайте ${String(key)} в server/.env (образец - .env.example)`);
  }
  return value;
}
