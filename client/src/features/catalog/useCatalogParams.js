import { CATALOG_VIEW, catalogQuerySchema } from '@app/shared';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router';

const VIEW_PARAM = 'view';
const PAGE_PARAM = 'page';
const VIEW_VALUES = Object.values(CATALOG_VIEW);

// Имена параметров берутся из самой схемы - список не нужно поддерживать вручную.
const CATALOG_KEYS = Object.keys(catalogQuerySchema.shape);

// Значения по умолчанию (страница 1, сортировка по дате и т. д.). Они не пишутся в адрес,
// чтобы он оставался коротким: «/» вместо «/?page=1&sort=startDate&order=asc...».
const DEFAULTS = catalogQuerySchema.parse({});

/** Параметры каталога из адреса как строки (пустые пропускаются). */
function readRawParams(searchParams) {
  const raw = {};
  for (const key of CATALOG_KEYS) {
    const value = searchParams.get(key);
    if (value) raw[key] = value;
  }
  return raw;
}

/**
 * Проверка схемой catalogQuerySchema. Недопустимые параметры (sort=abc, page=-1, dateTo раньше dateFrom)
 * отбрасываются - вместо них действуют значения по умолчанию. Возвращает и имена отброшенных,
 * чтобы исправить адрес.
 */
function parseCatalogParams(searchParams) {
  const raw = readRawParams(searchParams);
  const invalidKeys = [];

  // Каждый проход убирает хотя бы один ошибочный параметр, поэтому проходов не больше, чем параметров.
  for (let attempt = 0; attempt <= CATALOG_KEYS.length; attempt++) {
    const result = catalogQuerySchema.safeParse(raw);
    if (result.success) return { params: result.data, invalidKeys };

    const badKeys = result.error.issues
      .map((issue) => String(issue.path[0] ?? ''))
      .filter((key) => key in raw);
    if (badKeys.length === 0) break;
    for (const key of badKeys) {
      delete raw[key];
      invalidKeys.push(key);
    }
  }
  // Сюда попадаем, только если ошибку не удалось связать с параметром, - берём значения по умолчанию.
  return { params: DEFAULTS, invalidKeys: Object.keys(raw) };
}

function readView(searchParams) {
  return searchParams.get(VIEW_PARAM) === CATALOG_VIEW.MAP ? CATALOG_VIEW.MAP : CATALOG_VIEW.LIST;
}

function isDefaultValue(key, value) {
  return key in DEFAULTS && String(DEFAULTS[key]) === String(value);
}

/** Фильтры для карты - те же, что у списка, но без пагинации. */
export function toMapQuery(params) {
  const { page: _page, limit: _limit, ...filters } = params;
  return filters;
}

export function useCatalogParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { params, invalidKeys } = parseCatalogParams(searchParams);
  const view = readView(searchParams);

  const rawView = searchParams.get(VIEW_PARAM);
  if (rawView !== null && !VIEW_VALUES.includes(rawView)) invalidKeys.push(VIEW_PARAM);

  // Исправление адреса - синхронизация с внешней системой (историей браузера), поэтому в Effect.
  // replace: true - исправленный адрес заменяет ошибочный, а не добавляет запись в историю.
  // Ключ зависимости - строка: массив invalidKeys новый при каждой отрисовке.
  const invalidKeysKey = invalidKeys.join(',');
  useEffect(() => {
    if (!invalidKeysKey) return;
    setSearchParams(
      (previous) => {
        const next = new URLSearchParams(previous);
        for (const key of invalidKeysKey.split(',')) next.delete(key);
        return next;
      },
      { replace: true },
    );
  }, [invalidKeysKey, setSearchParams]);

  /**
   * Меняет параметры. При смене любого фильтра страница сбрасывается на первую:
   * иначе на «странице 5» нового, более узкого списка могло бы не оказаться выставок.
   */
  function setParams(patch) {
    setSearchParams((previous) => {
      const next = new URLSearchParams(previous);
      for (const [key, value] of Object.entries(patch)) {
        const isEmpty = value === undefined || value === null || value === '';
        const isDefaultView = key === VIEW_PARAM && value === CATALOG_VIEW.LIST;
        if (isEmpty || isDefaultView || isDefaultValue(key, value)) next.delete(key);
        else next.set(key, String(value));
      }
      const changesFilters = Object.keys(patch).some(
        (key) => key !== PAGE_PARAM && key !== VIEW_PARAM,
      );
      if (changesFilters && !(PAGE_PARAM in patch)) next.delete(PAGE_PARAM);
      return next;
    });
  }

  /** «Сбросить фильтры»: все параметры по умолчанию, режим «список / карта» сохраняется. */
  function resetParams() {
    setSearchParams((previous) => {
      const next = new URLSearchParams();
      const currentView = previous.get(VIEW_PARAM);
      if (currentView) next.set(VIEW_PARAM, currentView);
      return next;
    });
  }

  return { params, view, setParams, resetParams };
}
