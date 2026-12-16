// 1. Контур страны сохраняется в client/src/features/map/country.geo.json.
//    Файл хранится в репозитории, поэтому клиент во время работы к OpenStreetMap не обращается.
// 2. Контур каждого города записывается в cities.boundary (null, если контур не найден).

import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { BOUNDARY_SIMPLIFY, COUNTRY, NOMINATIM_DELAY_MS, NOMINATIM_SEARCH_URL } from '@app/shared';
import { asc, eq } from 'drizzle-orm';
import { z } from 'zod';
import { logger } from '../common/logger.js';
import { db, pool } from '../db/client.js';
import { cities } from '../db/schema.js';
import { fetchJson, wait } from './fetchJson.js';

const COUNTRY_FILE = resolve(
  import.meta.dirname,
  '../../../client/src/features/map/country.geo.json',
);

const COUNTRY_ONLY_FLAG = '--country-only';

const polygonSchema = z.object({
  type: z.literal('Polygon'),
  coordinates: z.array(z.array(z.array(z.number()))),
});
const multiPolygonSchema = z.object({
  type: z.literal('MultiPolygon'),
  coordinates: z.array(z.array(z.array(z.array(z.number())))),
});
const nominatimResponseSchema = z.object({
  features: z.array(z.object({ geometry: z.unknown() })),
});

/** Достаёт контур из ответа Nominatim; null - ничего не найдено или найдена не область. */
function extractBoundary(body) {
  const geometry = nominatimResponseSchema.parse(body).features[0]?.geometry;
  const parsed = z.union([polygonSchema, multiPolygonSchema]).safeParse(geometry);
  return parsed.success ? parsed.data : null;
}

/** Общие параметры поиска Nominatim. threshold - степень упрощения контура (меньше точек - меньше файл). */
function buildSearchUrl(params, threshold) {
  const url = new URL(NOMINATIM_SEARCH_URL);
  url.search = new URLSearchParams({
    ...params,
    countrycodes: COUNTRY.osmCountryCode,
    polygon_geojson: '1',
    polygon_threshold: String(threshold),
    format: 'geojson',
    limit: '1',
  }).toString();
  return url;
}

async function fetchCountryBoundary() {
  // Без поискового слова Nominatim отвечает 400 «Nothing to search for», поэтому страна
  // передаётся структурированным параметром country (код страны), а featureType уточняет тип объекта.
  const url = buildSearchUrl(
    { country: COUNTRY.osmCountryCode, featureType: 'country' },
    BOUNDARY_SIMPLIFY.country,
  );
  const boundary = extractBoundary(await fetchJson(url));
  if (!boundary) throw new Error(`Контур страны «${COUNTRY.nameRu}» не найден в OpenStreetMap`);
  return boundary;
}

async function saveCountryFile(boundary) {
  // Сохраняется только геометрия - в том же формате, что cities.boundary,
  // поэтому клиент рисует контур страны и контур города одним кодом.
  await writeFile(COUNTRY_FILE, `${JSON.stringify(boundary)}\n`, 'utf8');
}

async function fetchCityBoundary(cityName) {
  // Название города на русском: Nominatim ищет по всем языковым вариантам имени (name:ru и др.).
  const url = buildSearchUrl({ city: cityName }, BOUNDARY_SIMPLIFY.city);
  return extractBoundary(await fetchJson(url));
}

async function saveCityBoundary(cityId, boundary) {
  await db.update(cities).set({ boundary }).where(eq(cities.id, cityId));
}

async function updateCityBoundaries() {
  const cityList = await db
    .select({ id: cities.id, name: cities.name })
    .from(cities)
    .orderBy(asc(cities.id));
  let found = 0;

  for (const [index, city] of cityList.entries()) {
    // Пауза перед каждым запросом: перед первым - потому что только что был запрос контура страны.
    await wait(NOMINATIM_DELAY_MS);
    try {
      const boundary = await fetchCityBoundary(city.name);
      await saveCityBoundary(city.id, boundary);
      if (boundary) found += 1;
      logger.info(
        `[${index + 1}/${cityList.length}] ${city.name}: ${boundary ? 'контур' : 'нет контура'}`,
      );
    } catch (error) {
      // Ошибка одного города не останавливает остальные: его контур просто не обновится.
      logger.error({ err: error }, `[${index + 1}/${cityList.length}] ${city.name}: ошибка`);
    }
  }

  logger.info(`Контуры городов: найдено ${found} из ${cityList.length}`);
}

async function main() {
  try {
    logger.info(`Запрос контура страны (${COUNTRY.nameRu}) из OpenStreetMap...`);
    await saveCountryFile(await fetchCountryBoundary());
    logger.info(`Контур страны сохранён: ${COUNTRY_FILE}`);

    if (process.argv.includes(COUNTRY_ONLY_FLAG)) return;
    await updateCityBoundaries();
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  logger.error({ err: error }, 'Ошибка загрузки контуров');
  process.exitCode = 1;
});
