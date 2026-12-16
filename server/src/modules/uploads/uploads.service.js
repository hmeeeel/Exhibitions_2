// Загрузка изображений — обложек выставок. Файл сохраняется в UPLOAD_DIR под случайным именем,
// клиент получает его адрес и передаёт в поле imageUrl заявки или выставки.
import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { API_ROUTES, ERROR_CODES, IMAGE_UPLOAD } from "@app/shared";
import { AppError } from "../../common/AppError.js";
import { config } from "../../config.js";

/** Абсолютный путь к папке загрузок: её же раздаёт express.static в app.ts. */
export const uploadDir = resolve(config.UPLOAD_DIR);

// «Подписи» форматов — первые байты файла. Тип определяем по содержимому, а не по заголовку
// Content-Type или имени: их легко подделать, а под видом картинки можно прислать что угодно.
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
// WebP: «RIFF», 4 байта длины, затем «WEBP».
const RIFF = "RIFF";
const WEBP = "WEBP";
const WEBP_MARK_OFFSET = 8;

function startsWith(data, signature) {
  return signature.every((byte, index) => data[index] === byte);
}

/** Тип изображения по первым байтам файла; null — не JPEG, не PNG и не WebP. */
function detectImageType(data) {
  if (startsWith(data, JPEG_SIGNATURE)) return "image/jpeg";
  if (startsWith(data, PNG_SIGNATURE)) return "image/png";
  const isWebp =
    data.toString("ascii", 0, RIFF.length) === RIFF &&
    data.toString("ascii", WEBP_MARK_OFFSET, WEBP_MARK_OFFSET + WEBP.length) ===
      WEBP;
  return isWebp ? "image/webp" : null;
}

/**
 * Сохраняет изображение и возвращает его адрес.
 * body — тело запроса от express.raw: Buffer, если Content-Type был одним из допустимых,
 * иначе пустой объект {} (тогда это тоже ошибка INVALID_IMAGE).
 */
export async function saveImage(body) {
  if (!Buffer.isBuffer(body) || body.length === 0)
    throw new AppError(400, ERROR_CODES.INVALID_IMAGE);
  const type = detectImageType(body);
  if (!type) throw new AppError(400, ERROR_CODES.INVALID_IMAGE);

  // Случайное имя: файлы разных пользователей не перезаписывают друг друга, а адрес не угадать.
  const fileName = `${randomUUID()}.${IMAGE_UPLOAD.types[type]}`;
  await mkdir(uploadDir, { recursive: true });
  await writeFile(join(uploadDir, fileName), body);

  // Адрес абсолютный (поле image_url принимает только http/https), источник — адрес клиента:
  // в разработке Vite проксирует /api на сервер, в production клиент и API на одном адресе.
  return new URL(
    `${API_ROUTES.UPLOADS.FILES}/${fileName}`,
    config.CLIENT_URL,
  ).toString();
}
