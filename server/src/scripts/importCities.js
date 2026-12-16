import {
  COUNTRY,
  FIELD_RULES,
  IMPORT_CITIES_LIMIT,
  WIKIDATA_CITY_CLASS,
  WIKIDATA_SPARQL_URL,
} from '@app/shared';
import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { logger } from '../common/logger.js';
import { db, pool } from '../db/client.js';
import { cities } from '../db/schema.js';
import { fetchJson } from './fetchJson.js';

const SPARQL_QUERY = `
SELECT ?city ?nameRu ?coord ?population WHERE {
  {
    SELECT ?city (MAX(?pop) AS ?population) WHERE {
      hint:Query hint:optimizer "None".
      ?class wdt:P279* wd:${WIKIDATA_CITY_CLASS}.
      ?city wdt:P31 ?class.
      ?city wdt:P17 wd:${COUNTRY.wikidataId}.
      OPTIONAL { ?city wdt:P1082 ?pop. }
    }
    GROUP BY ?city
    ORDER BY DESC(?population)
    LIMIT ${IMPORT_CITIES_LIMIT}
  }
  ?city wdt:P625 ?coord;
        rdfs:label ?nameRu.
  FILTER(LANG(?nameRu) = "ru")
}
ORDER BY DESC(?population)
`;

// Форма ответа SPARQL (формат application/sparql-results+json): каждое поле - объект { value }.
const sparqlResponseSchema = z.object({
  results: z.object({
    bindings: z.array(
      z.object({
        city: z.object({ value: z.string() }),
        nameRu: z.object({ value: z.string() }),
        coord: z.object({ value: z.string() }),
      }),
    ),
  }),
});

// Координаты в Wikidata записаны как 'Point(13.38 52.51)' - сначала ДОЛГОТА, потом широта.
const POINT_PATTERN = /^Point\((-?[\d.]+) (-?[\d.]+)\)$/;
// Адрес элемента: 'http://www.wikidata.org/entity/Q64' - код 'Q64'.
const ENTITY_ID_PATTERN = /\/(Q\d+)$/;

async function fetchCities() {
  const url = new URL(WIKIDATA_SPARQL_URL);
  url.searchParams.set('query', SPARQL_QUERY);
  const body = await fetchJson(url, 'application/sparql-results+json');
  return sparqlResponseSchema.parse(body).results.bindings;
}

/** Превращает строку ответа в запись города; null - запись непригодна (нет координат, слишком длинное имя). */
function parseCity(row) {
  const idMatch = ENTITY_ID_PATTERN.exec(row.city.value);
  const pointMatch = POINT_PATTERN.exec(row.coord.value);
  const name = row.nameRu.value.trim();
  if (!idMatch || !pointMatch || !name || name.length > FIELD_RULES.cityName.max) return null;

  return {
    wikidataId: idMatch[1],
    name,
    lng: Number(pointMatch[1]),
    lat: Number(pointMatch[2]),
  };
}

function removeDuplicates(records) {
  const seenIds = new Set();
  const seenNames = new Set();
  return records.filter((record) => {
    const nameKey = record.name.toLowerCase();
    if (seenIds.has(record.wikidataId) || seenNames.has(nameKey)) return false;
    seenIds.add(record.wikidataId);
    seenNames.add(nameKey);
    return true;
  });
}

/** Сохраняет города в одной транзакции: при ошибке таблица остаётся в прежнем состоянии. */
async function saveCities(records) {
  if (records.length === 0) return { inserted: 0, updated: 0 };

  const rows = await db.transaction((tx) =>
    tx
      .insert(cities)
      .values(records)
      .onConflictDoUpdate({
        target: cities.wikidataId,
        // excluded - значения из строки, которую пытались вставить.
        set: {
          name: sql`excluded.name`,
          lat: sql`excluded.lat`,
          lng: sql`excluded.lng`,
        },
      })
      // Служебный столбец xmax равен 0 у только что вставленной строки и не равен 0 у обновлённой.
      // Так одним запросом узнаём, сколько записей добавлено, а сколько обновлено.
      .returning({ isInserted: sql`(xmax = 0)` }),
  );

  const inserted = rows.filter((row) => row.isInserted).length;
  return { inserted, updated: rows.length - inserted };
}

async function main() {
  try {
    logger.info(`Запрос городов (${COUNTRY.nameRu}) из Wikidata...`);
    const rows = await fetchCities();
    const parsed = rows.map(parseCity).filter((record) => record !== null);
    const records = removeDuplicates(parsed);
    const { inserted, updated } = await saveCities(records);
    logger.info(
      `Получено строк: ${rows.length}, уникальных городов: ${records.length}, ` +
        `добавлено: ${inserted}, обновлено: ${updated}`,
    );
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  logger.error({ err: error }, 'Ошибка импорта городов');
  process.exitCode = 1;
});
