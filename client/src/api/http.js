// Единый модуль запросов к API. Все запросы клиента идут только через request().
//
// Что он делает:
// - отправляет JSON с cookie (credentials: 'include'): токены лежат в HttpOnly-cookie, JS их не видит;
// - неуспешный ответ превращает в ApiError с кодом из ERROR_CODES;
// - на 401 один раз обновляет сессию (POST /api/auth/refresh) и повторяет исходный запрос.
//   Одновременные 401 ждут ОДИН общий запрос обновления, а не отправляют каждый свой.
import { API_ROUTES, ERROR_CODES, ERROR_MESSAGES, UI_TEXTS } from '@app/shared';

const UNAUTHORIZED_STATUS = 401;
const NO_CONTENT_STATUS = 204;

// Статус 0 - ответа нет вовсе (сеть недоступна, сервер выключен).
const NETWORK_ERROR_STATUS = 0;

/** Ошибка запроса к API. code - стабильный код из ERROR_CODES, по нему выбирается реакция. */
export class ApiError extends Error {
  /** Секунды из заголовка Retry-After (ответ 429); null - заголовка нет. */

  constructor(params) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
    this.retryAfterSeconds = params.retryAfterSeconds ?? null;
  }
}

// ----- Сеанс истёк -----

// Что делать, когда обновить сессию не удалось. Задаёт AuthProvider (сброс пользователя,
// сообщение, переход на вход). Модуль запросов о React ничего не знает - он только вызывает функцию.
let onSessionExpired = () => {};

export function setSessionExpiredHandler(handler) {
  onSessionExpired = handler;
}

// Для этих маршрутов 401 - обычный ответ (неверный пароль, нет сессии), обновлять сессию не нужно.
const NO_REFRESH_URLS = new Set([
  API_ROUTES.AUTH.LOGIN,
  API_ROUTES.AUTH.REGISTER,
  API_ROUTES.AUTH.REFRESH,
]);

// ----- Отправка и разбор ответа -----

/**
 * Тело и заголовок запроса. Обычно это JSON; файл (Blob, например File из поля выбора фото)
 * отправляется как есть, с его собственным типом (image/jpeg и т. п.).
 */
function encodeBody(body) {
  if (body === undefined) return {};
  if (body instanceof Blob) return { headers: { 'Content-Type': body.type }, body };
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}

async function sendRequest(method, url, body) {
  try {
    return await fetch(url, {
      method,
      credentials: 'include',
      ...encodeBody(body),
    });
  } catch {
    // fetch отклоняет промис только при сетевой ошибке; HTTP-ошибки (4xx, 5xx) приходят ответом.
    throw new ApiError({
      status: NETWORK_ERROR_STATUS,
      code: ERROR_CODES.SERVICE_UNAVAILABLE,
      message: UI_TEXTS.networkError,
    });
  }
}

function isApiErrorBody(value) {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const { error } = value;
  return typeof error === 'object' && error !== null && 'code' in error && 'message' in error;
}

function readRetryAfter(response) {
  const header = response.headers.get('Retry-After');
  const seconds = Number(header);
  return header && Number.isFinite(seconds) ? seconds : null;
}

/** Ответ с ошибкой - ApiError. Если тело не в нашем формате (например, HTML прокси), код подбирается по статусу. */
async function parseError(response) {
  const body = await response.json().catch(() => null);
  const retryAfterSeconds = readRetryAfter(response);
  if (isApiErrorBody(body)) {
    return new ApiError({
      status: response.status,
      ...body.error,
      retryAfterSeconds,
    });
  }
  const code =
    response.status === UNAUTHORIZED_STATUS ? ERROR_CODES.UNAUTHORIZED : ERROR_CODES.INTERNAL_ERROR;
  return new ApiError({
    status: response.status,
    code,
    message: ERROR_MESSAGES[code],
    retryAfterSeconds,
  });
}

/** Успешный ответ - данные. 204 - тела нет. */
async function parseBody(response) {
  if (response.status === NO_CONTENT_STATUS) return undefined;
  return await response.json();
}

// ----- Обновление сессии -----

// Промис текущего обновления. Пока он не завершился, все новые 401 ждут именно его.
let refreshPromise = null;

/**
 * Один общий запрос обновления сессии для всех одновременных 401.
 * Успех - сервер поставил новые cookie. Ошибка - ApiError (UNAUTHORIZED или REFRESH_RACE).
 */
function refreshOnce() {
  refreshPromise ??= (async () => {
    try {
      const response = await sendRequest('POST', API_ROUTES.AUTH.REFRESH);
      if (!response.ok) throw await parseError(response);
    } finally {
      refreshPromise = null;
    }
  })();
  return refreshPromise;
}

// ----- Главная функция -----

/**
 * Запрос к API. Возвращает данные ответа или бросает ApiError.
 *
 * На 401 (кроме входа, регистрации и самого refresh):
 * - обновление прошло - исходный запрос повторяется один раз;
 * - REFRESH_RACE (сессию только что обновила другая вкладка, cookie уже новые) - повтор без сброса;
 * - UNAUTHORIZED - сессии нет: вызывается обработчик «сессия истекла», запрос завершается ошибкой 401.
 */
export async function request(method, url, body, options = {}) {
  const response = await sendRequest(method, url, body);
  if (response.ok) return parseBody(response);

  const error = await parseError(response);
  if (error.status !== UNAUTHORIZED_STATUS || NO_REFRESH_URLS.has(url)) throw error;

  try {
    await refreshOnce();
  } catch (refreshError) {
    const isRace =
      refreshError instanceof ApiError && refreshError.code === ERROR_CODES.REFRESH_RACE;
    if (!isRace) {
      if (options.notifySessionExpired !== false) onSessionExpired();
      throw error;
    }
  }

  // Повтор ровно один раз: если снова 401, ошибка уходит вызывающему коду без нового обновления.
  const retried = await sendRequest(method, url, body);
  if (retried.ok) return parseBody(retried);
  throw await parseError(retried);
}

// ----- Строка запроса -----

/**
 * Добавляет к адресу параметры query, пропуская пустые значения.
 * withQuery('/api/exhibitions', { page: 2, q: undefined }) - '/api/exhibitions?page=2'
 */
export function withQuery(url, params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${url}?${query}` : url;
}
