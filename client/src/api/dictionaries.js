import { API_ROUTES, buildPath } from '@app/shared';
import { request, withQuery } from './http';

export async function fetchCategories() {
  const { items } = await request('GET', API_ROUTES.CATALOG.CATEGORIES);
  return items;
}

/**
 * Города по алфавиту. withExhibitions = true - только города с выставками (фильтр каталога),
 * false - все города (форма заявки).
 */
export async function fetchCities(withExhibitions) {
  const { items } = await request('GET', withQuery(API_ROUTES.CATALOG.CITIES, { withExhibitions }));
  return items;
}

/** Город с контуром (boundary - GeoJSON или null). */
export async function fetchCity(id) {
  const { city } = await request('GET', buildPath(API_ROUTES.CATALOG.CITY, { id }));
  return city;
}
