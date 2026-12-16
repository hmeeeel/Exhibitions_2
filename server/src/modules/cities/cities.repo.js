import { asc, eq, exists } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { cities, exhibitions } from '../../db/schema.js';

const cityListColumns = {
  id: cities.id,
  name: cities.name,
  lat: cities.lat,
  lng: cities.lng,
};

/**
 * Города по алфавиту. withExhibitions = true - только города, где есть хотя бы одна выставка
 * (фильтр каталога), false - все города (форма заявки).
 */
export function findCities(withExhibitions) {
  // EXISTS останавливается на первой найденной выставке и не размножает строки городов, как JOIN.
  const hasExhibitions = exists(
    db.select({ id: exhibitions.id }).from(exhibitions).where(eq(exhibitions.cityId, cities.id)),
  );
  return db
    .select(cityListColumns)
    .from(cities)
    .where(withExhibitions ? hasExhibitions : undefined)
    .orderBy(asc(cities.name));
}

/** Город вместе с контуром (boundary - GeoJSON или null). */
export async function findCityById(cityId) {
  const [city] = await db
    .select({ ...cityListColumns, boundary: cities.boundary })
    .from(cities)
    .where(eq(cities.id, cityId));
  return city;
}
