// Что удаляется:
//   - refresh-токены, срок которых истёк или которые отозваны более REVOKED_TOKENS_KEEP_DAYS дней назад.
//     Свежие отозванные токены нарочно сохраняются: по ним сервер распознаёт повторное использование
//     украденного токена и гонку обновления (REFRESH_RACE);
//   - прочитанные уведомления старше READ_NOTIFICATIONS_KEEP_DAYS дней. Непрочитанные не трогаем;
//   - загруженные изображения, на которые не ссылается ни выставка, ни заявка, старше
//     IMAGE_UPLOAD.orphanKeepHours часов (пользователь выбрал фото, но форму так и не отправил).
import { readdir, rm, stat } from 'node:fs/promises';
import { basename, join } from 'node:path';
import {
  API_ROUTES,
  IMAGE_UPLOAD,
  MS_PER_HOUR,
  READ_NOTIFICATIONS_KEEP_DAYS,
  REVOKED_TOKENS_KEEP_DAYS,
} from '@app/shared';
import { and, isNotNull, like, lt, or, sql } from 'drizzle-orm';
import { logger } from '../common/logger.js';
import { db, pool } from '../db/client.js';
import { exhibitions, notifications, refreshTokens, submissions } from '../db/schema.js';
import { uploadDir } from '../modules/uploads/uploads.service.js';

/** Момент «N дней назад» по часам БД - тот же, что и now() в остальных запросах. */
function daysAgo(days) {
  return sql`now() - make_interval(days => ${days})`;
}

async function deleteOldRefreshTokens() {
  const border = daysAgo(REVOKED_TOKENS_KEEP_DAYS);
  // revoked_at IS NULL у действующих токенов: сравнение с NULL даёт NULL, такие строки не удаляются.
  const deleted = await db
    .delete(refreshTokens)
    .where(or(lt(refreshTokens.expiresAt, border), lt(refreshTokens.revokedAt, border)))
    .returning({ id: refreshTokens.id });
  return deleted.length;
}

async function deleteOldReadNotifications() {
  const deleted = await db
    .delete(notifications)
    .where(
      and(
        isNotNull(notifications.readAt),
        lt(notifications.createdAt, daysAgo(READ_NOTIFICATIONS_KEEP_DAYS)),
      ),
    )
    .returning({ id: notifications.id });
  return deleted.length;
}

/** Имена загруженных файлов, на которые ссылаются выставки и заявки (из адреса берём только имя). */
async function usedImageNames() {
  const pattern = `%${API_ROUTES.UPLOADS.FILES}/%`;
  const [exhibitionRows, submissionRows] = await Promise.all([
    db
      .select({ url: exhibitions.imageUrl })
      .from(exhibitions)
      .where(like(exhibitions.imageUrl, pattern)),
    db
      .select({ url: submissions.imageUrl })
      .from(submissions)
      .where(like(submissions.imageUrl, pattern)),
  ]);
  const names = [...exhibitionRows, ...submissionRows].map((row) => basename(row.url ?? ''));
  return new Set(names);
}

async function deleteOrphanImages() {
  // Папки ещё нет - значит, ничего не загружали.
  const fileNames = await readdir(uploadDir).catch(() => []);
  const used = await usedImageNames();
  const border = Date.now() - IMAGE_UPLOAD.orphanKeepHours * MS_PER_HOUR;
  let deleted = 0;
  for (const fileName of fileNames) {
    if (used.has(fileName)) continue;
    const path = join(uploadDir, fileName);
    // Свежий файл не трогаем: его могли загрузить минуту назад для формы, которую ещё заполняют.
    const { mtimeMs } = await stat(path);
    if (mtimeMs > border) continue;
    await rm(path);
    deleted += 1;
  }
  return deleted;
}

async function main() {
  try {
    const tokens = await deleteOldRefreshTokens();
    const readNotifications = await deleteOldReadNotifications();
    const images = await deleteOrphanImages();
    logger.info(
      { event: 'db.cleanup', tokens, readNotifications, images },
      `Очистка завершена: refresh-токенов удалено ${tokens}, прочитанных уведомлений - ${readNotifications}, неиспользованных изображений - ${images}`,
    );
  } finally {
    // Закрываем пул, иначе процесс не завершится: открытые соединения держат его живым.
    await pool.end();
  }
}

main().catch((error) => {
  logger.error({ err: error }, 'Ошибка очистки БД');
  process.exitCode = 1;
});
