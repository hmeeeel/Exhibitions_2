import { EXHIBITION_SORT, SORT_ORDER } from '@app/shared';
import { and, asc, count, desc, eq, gte, ilike, isNotNull, lte, or, sql } from 'drizzle-orm';
import { containsPattern } from '../../common/escapeLike.js';
import { toOffset } from '../../common/pagination.js';
import { sqlToday } from '../../common/sqlToday.js';
import { db } from '../../db/client.js';
import {
  exhibitions,
  savedExhibitions,
  vCategoryEngagement,
  vExhibitionCards,
} from '../../db/schema.js';

const v = vExhibitionCards;

const cardColumns = {
  id: v.id,
  title: v.title,
  categoryId: v.categoryId,
  categoryName: v.categoryName,
  cityId: v.cityId,
  cityName: v.cityName,
  address: v.address,
  lat: v.lat,
  lng: v.lng,
  startDate: v.startDate,
  endDate: v.endDate,
  price: v.price,
  imageUrl: v.imageUrl,
  savedCount: v.savedCount,
  createdAt: v.createdAt,
  updatedAt: v.updatedAt,
};

const fullColumns = { ...cardColumns, description: v.description };

/**
 * Поле isSaved: есть ли выставка в списке текущего пользователя.
 * Работает вместе с leftJoinSaved: если строки в saved_exhibitions нет, user_id будет NULL.
 */
const isSavedColumn = sql`${savedExhibitions.userId} IS NOT NULL`;

/** Условие LEFT JOIN с личным списком конкретного пользователя. */
function savedJoinCondition(userId) {
  return and(eq(savedExhibitions.exhibitionId, v.id), eq(savedExhibitions.userId, userId));
}

// ===== Фильтр и сортировка каталога =====

/**
 * Условия WHERE для каталога. Одна функция для списка и для карты - поэтому в обоих видах
 * всегда одни и те же выставки. and() пропускает undefined и объединяет только заданные условия.
 */
export function buildCatalogConditions(params) {
  const conditions = [];
  // Поиск по названию и по площадке (адресу): «Пергамон» найдёт и выставку, и площадку.
  if (params.q) {
    const pattern = containsPattern(params.q);
    const matches = or(ilike(v.title, pattern), ilike(v.address, pattern));
    if (matches) conditions.push(matches);
  }
  if (params.cityId) conditions.push(eq(v.cityId, params.cityId));
  if (params.categoryId) conditions.push(eq(v.categoryId, params.categoryId));
  // Пересечение периодов: выставка идёт хотя бы один день из [dateFrom, dateTo].
  if (params.dateFrom) conditions.push(gte(v.endDate, params.dateFrom));
  if (params.dateTo) conditions.push(lte(v.startDate, params.dateTo));
  // По умолчанию завершённые скрыты: дата окончания не раньше «сегодня» в часовом поясе страны.
  if (!params.includePast) conditions.push(gte(v.endDate, sqlToday));
  return and(...conditions);
}

/**
 * Столбец сортировки - только из этого словаря: название столбца никогда не берётся
 * напрямую из запроса пользователя. Record гарантирует, что для каждого значения sort есть столбец.
 */
const SORT_COLUMNS = {
  [EXHIBITION_SORT.START_DATE]: v.startDate,
  [EXHIBITION_SORT.TITLE]: v.title,
  [EXHIBITION_SORT.SAVED_COUNT]: v.savedCount,
};

/**
 * ORDER BY каталога. Второй ключ - id: при одинаковых значениях (например, одна дата начала)
 * порядок строк всё равно постоянный, и при переходе по страницам строки не повторяются и не теряются.
 */
function catalogOrder(sort, order) {
  const direction = order === SORT_ORDER.DESC ? desc : asc;
  return [direction(SORT_COLUMNS[sort]), asc(v.id)];
}

// ===== Каталог =====

/** Количество строк представления по условию (для поля total страницы). */
async function countCards(where) {
  const [row] = await db.select({ total: count() }).from(v).where(where);
  return row?.total ?? 0;
}

/**
 * Страница каталога. userId передаётся, если пользователь вошёл: тогда у каждой карточки есть isSaved.
 * Список и общее число строк запрашиваются параллельно - это два независимых запроса.
 */
export async function findCatalogPage(params, userId) {
  const where = buildCatalogConditions(params);
  const orderBy = catalogOrder(params.sort, params.order);
  const offset = toOffset(params.page, params.limit);

  const itemsQuery =
    userId === undefined
      ? db.select(cardColumns).from(v)
      : db
          .select({ ...cardColumns, isSaved: isSavedColumn })
          .from(v)
          .leftJoin(savedExhibitions, savedJoinCondition(userId));

  const [items, total] = await Promise.all([
    itemsQuery
      .where(where)
      .orderBy(...orderBy)
      .limit(params.limit)
      .offset(offset),
    countCards(where),
  ]);
  return { items, total };
}

/**
 * Метки карты: те же фильтры и порядок, что у списка, только выставки с координатами.
 * Берём на одну строку больше лимита: если она нашлась, значит выставок больше лимита (truncated).
 */
export function findMapMarkers(params, limit) {
  return db
    .select({
      id: v.id,
      title: v.title,
      cityName: v.cityName,
      startDate: v.startDate,
      endDate: v.endDate,
      imageUrl: v.imageUrl,
      lat: v.lat,
      lng: v.lng,
    })
    .from(v)
    .where(and(buildCatalogConditions(params), isNotNull(v.lat), isNotNull(v.lng)))
    .orderBy(...catalogOrder(params.sort, params.order))
    .limit(limit + 1);
}

/** Выставка целиком; с userId - вместе с isSaved. */
export async function findExhibitionById(exhibitionId, userId) {
  if (userId === undefined) {
    const [row] = await db.select(fullColumns).from(v).where(eq(v.id, exhibitionId));
    return row;
  }
  const [row] = await db
    .select({ ...fullColumns, isSaved: isSavedColumn })
    .from(v)
    .leftJoin(savedExhibitions, savedJoinCondition(userId))
    .where(eq(v.id, exhibitionId));
  return row;
}

/** Есть ли выставка (без чтения всех полей). */
export async function exhibitionExists(exhibitionId) {
  const [row] = await db
    .select({ id: exhibitions.id })
    .from(exhibitions)
    .where(eq(exhibitions.id, exhibitionId));
  return row !== undefined;
}

// ===== Личный список =====

/** Страница личного списка: сначала недавно сохранённые. */
export async function findSavedPage(userId, page, limit) {
  const where = eq(savedExhibitions.userId, userId);
  const [items, [totalRow]] = await Promise.all([
    db
      .select({ ...cardColumns, isSaved: isSavedColumn })
      .from(savedExhibitions)
      .innerJoin(v, eq(v.id, savedExhibitions.exhibitionId))
      .where(where)
      .orderBy(desc(savedExhibitions.createdAt), desc(v.id))
      .limit(limit)
      .offset(toOffset(page, limit)),
    db.select({ total: count() }).from(savedExhibitions).where(where),
  ]);
  return { items, total: totalRow?.total ?? 0 };
}

// ===== Изменение выставок =====

/** Вставка выставки; executor - транзакция публикации. */
export async function insertExhibition(executor, values) {
  const [row] = await executor.insert(exhibitions).values(values).returning();
  if (!row) throw new Error('INSERT exhibitions не вернул строку');
  return row;
}

/** Изменение подмножества полей. false - выставки нет. updated_at обновит триггер. */
export async function updateExhibition(exhibitionId, values) {
  const updated = await db
    .update(exhibitions)
    .set(values)
    .where(eq(exhibitions.id, exhibitionId))
    .returning({ id: exhibitions.id });
  return updated.length > 0;
}

/** Удаление («снятие с публикации», Р-8). false - выставки нет. */
export async function deleteExhibition(exhibitionId) {
  const deleted = await db
    .delete(exhibitions)
    .where(eq(exhibitions.id, exhibitionId))
    .returning({ id: exhibitions.id });
  return deleted.length > 0;
}

// ===== Администрирование =====

/** Все выставки, включая завершённые; сначала с поздней датой начала. q - поиск по названию. */
export async function findAdminPage(q, page, limit) {
  const where = q ? ilike(v.title, containsPattern(q)) : undefined;
  const [items, total] = await Promise.all([
    db
      .select(cardColumns)
      .from(v)
      .where(where)
      .orderBy(desc(v.startDate), desc(v.id))
      .limit(limit)
      .offset(toOffset(page, limit)),
    countCards(where),
  ]);
  return { items, total };
}

/** Числа для сводки: всего выставок и активных (не завершённых). */
export async function countExhibitions() {
  // count(*) FILTER (WHERE ...) считает активные в том же проходе по таблице.
  const [row] = await db
    .select({
      total: count(),
      active: sql`count(*) FILTER (WHERE ${exhibitions.endDate} >= ${sqlToday})`.mapWith(Number),
    })
    .from(exhibitions);
  return { total: row?.total ?? 0, active: row?.active ?? 0 };
}

/** Выставки, которые чаще всего сохраняют. */
export function findTopSaved(limit) {
  return db.select(cardColumns).from(v).orderBy(desc(v.savedCount), asc(v.id)).limit(limit);
}

/** Статистика по категориям (представление v_category_engagement). */
export function findCategoryEngagement() {
  return db
    .select()
    .from(vCategoryEngagement)
    .orderBy(desc(vCategoryEngagement.exhibitionsCount), asc(vCategoryEngagement.categoryName));
}
