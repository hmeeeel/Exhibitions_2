import { API_ROUTES, buildPath } from '@app/shared';
import { request, withQuery } from './http';

/** Страница каталога. Параметры - из useCatalogParams (уже проверены схемой). */
export function fetchCatalog(params) {
  return request('GET', withQuery(API_ROUTES.CATALOG.EXHIBITIONS, params));
}

/** Метки карты по тем же фильтрам, что и список. */
export function fetchMapMarkers(params) {
  return request('GET', withQuery(API_ROUTES.CATALOG.EXHIBITIONS_MAP, params));
}

export async function fetchExhibition(id) {
  const { exhibition } = await request('GET', buildPath(API_ROUTES.CATALOG.EXHIBITION, { id }));
  return exhibition;
}
