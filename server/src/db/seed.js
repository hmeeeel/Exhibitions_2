import { DEFAULT_CATEGORIES, ROLES } from '@app/shared';
import { eq } from 'drizzle-orm';
import { logger } from '../common/logger.js';
import { requireConfigValue } from '../config.js';
import { hashPassword } from '../modules/auth/password.js';
import { db, pool } from './client.js';
import { categories, users } from './schema.js';

async function seedCategories() {
  const inserted = await db
    .insert(categories)
    .values(DEFAULT_CATEGORIES.map((name) => ({ name })))
    .onConflictDoNothing() //категория с таким названием (без учёта регистра) уже есть - пропускаем.
    .returning({ id: categories.id });
  logger.info(`Категории: добавлено ${inserted.length} из ${DEFAULT_CATEGORIES.length}`);
}

async function seedAdmin() {
  const email = requireConfigValue('ADMIN_EMAIL').toLowerCase();
  const name = requireConfigValue('ADMIN_NAME');
  const password = requireConfigValue('ADMIN_PASSWORD');

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
  if (existing) {
    logger.info(`Администратор ${email} уже существует - пропускаем`);
    return;
  }

  await db.insert(users).values({
    email,
    name,
    passwordHash: await hashPassword(password),
    role: ROLES.ADMIN,
    emailVerifiedAt: new Date(),
  });
  logger.info(`Администратор ${email} создан`);
}

async function main() {
  try {
    await seedCategories();
    await seedAdmin();
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  logger.error({ err: error }, 'Ошибка заполнения БД');
  process.exitCode = 1;
});
