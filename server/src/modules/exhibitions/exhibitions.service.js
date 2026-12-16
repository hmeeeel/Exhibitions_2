import { ERROR_CODES, LIVE_SCOPES, MAP_MARKERS_MAX, TOP_SAVED_LIMIT, today } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { makePage } from '../../common/pagination.js';
import { db } from '../../db/client.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as notificationsService from '../notifications/notifications.service.js';
import * as exhibitionsRepo from './exhibitions.repo.js';

// ===== Живые обновления =====

/**
 * Выставки изменились (опубликована, изменена или удалена): каталог, карта и города - у всех,
 * таблица выставок и сводка - у администраторов. Вызывать после фиксации транзакции.
 */
function publishExhibitionsChanged() {
  publishChange('all', [LIVE_SCOPES.EXHIBITIONS, LIVE_SCOPES.CITIES]);
  publishChange('admins', [LIVE_SCOPES.ADMIN_EXHIBITIONS, LIVE_SCOPES.ADMIN_STATS]);
}

// ===== Преобразование строк БД в ответ API =====

function withIsoDates(row) {
  return {
    ...row,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function notFound() {
  return new AppError(404, ERROR_CODES.NOT_FOUND);
}

// ===== Каталог =====

/** GET /api/exhibitions. userId - если пользователь вошёл (для поля isSaved). */
export async function listCatalog(query, userId) {
  const { items, total } = await exhibitionsRepo.findCatalogPage(query, userId);
  return makePage(items.map(withIsoDates), total, query.page, query.limit);
}

/** GET /api/exhibitions/map - не больше MAP_MARKERS_MAX меток. */
export async function listMapMarkers(query) {
  const rows = await exhibitionsRepo.findMapMarkers(query, MAP_MARKERS_MAX);
  const items = [];
  for (const row of rows.slice(0, MAP_MARKERS_MAX)) {
    if (row.lat === null || row.lng === null) continue;
    items.push({ ...row, lat: row.lat, lng: row.lng });
  }
  // Репозиторий вернул на одну строку больше лимита - значит, выставок больше, чем показано.
  return { items, truncated: rows.length > MAP_MARKERS_MAX };
}

/** Выставка целиком или 404. userId - для поля isSaved. */
export async function getExhibition(exhibitionId, userId) {
  const row = await exhibitionsRepo.findExhibitionById(exhibitionId, userId);
  if (!row) throw notFound();
  return withIsoDates(row);
}

/** Проверка существования выставки: нет - 404. */
export async function ensureExhibitionExists(exhibitionId) {
  if (!(await exhibitionsRepo.exhibitionExists(exhibitionId))) throw notFound();
}

// ===== Личный список =====

export async function listSaved(userId, page, limit) {
  const { items, total } = await exhibitionsRepo.findSavedPage(userId, page, limit);
  return makePage(items.map(withIsoDates), total, page, limit);
}

// ===== Публикация =====

/** Созданная выставка и уведомления, которые нужно отправить после фиксации транзакции. */

export async function publishExhibition(tx, data) {
  const exhibition = await exhibitionsRepo.insertExhibition(tx, data);
  // О завершённой выставке уведомлять бессмысленно. Даты 'YYYY-MM-DD' сравниваются как строки.
  if (exhibition.endDate < today()) return { exhibitionId: exhibition.id, notifications: [] };

  const notifications = await notificationsService.createForExhibition(tx, exhibition);
  return { exhibitionId: exhibition.id, notifications };
}

/**
 * После фиксации транзакции: читает опубликованную выставку (для ответа API)
 * и отправляет уведомления открытым WebSocket-соединениям.
 */
export async function notifyPublished(result) {
  const exhibition = await getExhibition(result.exhibitionId);
  notificationsService.deliver(result.notifications, exhibition);
  publishExhibitionsChanged();
  return exhibition;
}

// ===== Администрирование =====

/** POST /api/admin/exhibitions - публикация от имени администратора. */
export async function createExhibition(data) {
  const result = await db.transaction((tx) => publishExhibition(tx, data));
  return notifyPublished(result);
}

/** PATCH /api/admin/exhibitions/:id - изменение подмножества полей. */
export async function updateExhibition(exhibitionId, data) {
  // Если новая дата окончания окажется раньше даты начала, которая уже в БД (или координаты
  // останутся без пары), сработает CHECK, и errorHandler ответит 400.
  const found = await exhibitionsRepo.updateExhibition(exhibitionId, data);
  if (!found) throw notFound();
  publishExhibitionsChanged();
  return getExhibition(exhibitionId);
}

/** DELETE /api/admin/exhibitions/:id. Сохранения и уведомления удалятся каскадно. */
export async function deleteExhibition(exhibitionId) {
  const found = await exhibitionsRepo.deleteExhibition(exhibitionId);
  if (!found) throw notFound();
  publishExhibitionsChanged();
  // Уведомления об удалённой выставке удалились каскадно - у подписчиков обновится список.
  publishChange('all', [LIVE_SCOPES.NOTIFICATIONS]);
}

/** GET /api/admin/exhibitions - все выставки, включая завершённые. */
export async function listForAdmin(query) {
  const { items, total } = await exhibitionsRepo.findAdminPage(query.q, query.page, query.limit);
  return makePage(items.map(withIsoDates), total, query.page, query.limit);
}

/** Часть сводки администратора, относящаяся к выставкам. */
export async function getExhibitionStats() {
  const [counts, topSaved, byCategory] = await Promise.all([
    exhibitionsRepo.countExhibitions(),
    exhibitionsRepo.findTopSaved(TOP_SAVED_LIMIT),
    exhibitionsRepo.findCategoryEngagement(),
  ]);
  return {
    exhibitionsTotal: counts.total,
    exhibitionsActive: counts.active,
    topSaved: topSaved.map(withIsoDates),
    byCategory,
  };
}
