import { requireConfigValue } from '../config.js';

/**
 * Выполняет GET-запрос и возвращает разобранный JSON.
 * Внешнему сервису нельзя доверять: вызывающий код сам проверяет форму данных.
 */
export async function fetchJson(url, accept = 'application/json') {
  const response = await fetch(url, {
    headers: {
      'User-Agent': requireConfigValue('DATA_USER_AGENT'),
      Accept: accept,
    },
  });
  if (!response.ok) {
    throw new Error(`Запрос ${url.origin}${url.pathname} завершился ошибкой ${response.status}`);
  }
  return response.json();
}

/** Пауза между запросами (Nominatim разрешает не больше одного запроса в секунду). */
export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
