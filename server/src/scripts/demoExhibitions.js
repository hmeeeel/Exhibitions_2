import { and, inArray, isNotNull } from 'drizzle-orm';
import { logger } from '../common/logger.js';
import { db, pool } from '../db/client.js';
import { categories, cities, exhibitions } from '../db/schema.js';

const DEMO_EXHIBITIONS = [
  // ===== Минск (5) =====
  {
    title: 'Дом Рождества. Фабрика чудес',
    description:
      'Интерактивная выставка для взрослых и детей в Доме экспериментального искусства: ' +
      'новогодние декорации, сказочные герои и фотозоны. Четвёртый сезон проекта.',
    cityName: 'Минск',
    categoryName: 'Современное искусство',
    address: 'Машерова, 15/1 (вход со двора)',
    lat: 53.9151246,
    lng: 27.5664369,
    startDate: '2026-12-09',
    endDate: '2026-12-30',
    price: 33,
  },
  {
    title: 'Иван Хруцкий. Натюрморт и портрет',
    description:
      'Камерная выставка работ Ивана Хруцкого из фондов музея: натюрморты с цветами и фруктами, ' +
      'портреты и семейные сцены первой половины XIX века.',
    cityName: 'Минск',
    categoryName: 'Живопись',
    address: 'Ленина, 20',
    lat: 53.898377,
    lng: 27.5606454,
    startDate: '2026-10-15',
    endDate: '2026-12-20',
    price: 12,
  },
  {
    title: 'Минск 1969. Город в объективе Анатолия Наливаева',
    description:
      'Фотовыставка о повседневном Минске конца 1960-х: улицы, витрины, трамваи и горожане ' +
      'в кадрах классика белорусской городской фотографии.',
    cityName: 'Минск',
    categoryName: 'Фотография',
    address: 'Некрасова, 3',
    lat: 53.9300349,
    lng: 27.5966033,
    startDate: '2026-11-05',
    endDate: '2026-12-28',
    price: 8,
  },
  {
    title: 'Белорусский авангард 1920-х: утраченный архив',
    description:
      'Экспозиция о театральном и художественном авангарде 1920-х годов: эскизы декораций, ' +
      'плакаты и документы мастерских, работавших в Минске и Витебске.',
    cityName: 'Минск',
    categoryName: 'Живопись',
    address: 'Козлова, 3',
    lat: 53.9103215,
    lng: 27.5795481,
    startDate: '2026-09-20',
    endDate: '2026-12-14',
    price: 10,
  },
  {
    title: 'Плакат Победы. 1941–1945',
    description:
      'Выставка фронтового плаката из собрания музея: агитационные листы военных лет, ' +
      'история их создания и типографии, работавшие в эвакуации.',
    cityName: 'Минск',
    categoryName: 'История',
    address: 'пр-т Машерова, 5',
    lat: 53.9141516,
    lng: 27.5381895,
    startDate: '2026-12-10',
    endDate: '2026-12-31',
    price: 0,
  },

  // ===== Гомель (3) =====
  {
    title: 'Румянцевы и Паскевичи: коллекция дворца',
    description:
      'Постоянная экспозиция дворцового комплекса: живопись, мебель и предметы быта ' +
      'из собраний двух семей, владевших Гомелем более полутора веков.',
    cityName: 'Гомель',
    categoryName: 'История',
    address: 'площадь Ленина, 4',
    lat: 52.422281,
    lng: 31.0169086,
    startDate: '2026-10-01',
    endDate: '2026-12-31',
    price: 9,
  },
  {
    title: 'Гомель 1910: город на открытках',
    description:
      'Выставка старинных открыток и фотографий Гомеля начала XX века: рыночная площадь, ' +
      'синагога, мост через Сож и лица горожан.',
    cityName: 'Гомель',
    categoryName: 'История',
    address: 'Карповича, 4',
    lat: 52.4308513,
    lng: 31.0028797,
    startDate: '2026-11-12',
    endDate: '2026-12-27',
    price: 5,
  },
  {
    title: 'Полесье в пейзаже',
    description:
      'Живопись и графика о полесских болотах, реках и лесах: от классического пейзажа ' +
      'XIX века до работ современных белорусских художников.',
    cityName: 'Гомель',
    categoryName: 'Живопись',
    address: 'Ирининская, 16',
    lat: 52.4282778,
    lng: 31.0054909,
    startDate: '2026-09-05',
    endDate: '2026-10-20',
    price: 7,
  },

  // ===== Другие города (2) =====
  {
    title: 'Марк Шагал. Окно в Витебск',
    description:
      'Выставка графики и живописи Марка Шагала, связанной с родным городом: витебские ' +
      'дворы, окна, летящие фигуры и воспоминания художника.',
    cityName: 'Витебск',
    categoryName: 'Живопись',
    address: 'Путна, 25',
    lat: 55.1998324,
    lng: 30.2020923,
    startDate: '2026-07-01',
    endDate: '2026-08-31',
    price: 10,
  },
  {
    title: 'Старый замок: реставрация и открытие',
    description:
      'Экспозиция об истории и реставрации Старого замка в Гродно: археологические находки, ' +
      'чертежи и фотографии до и после восстановления.',
    cityName: 'Гродно',
    categoryName: 'Архитектура',
    address: 'Старый замок',
    lat: 53.6773049,
    lng: 23.8229859,
    startDate: '2026-05-15',
    endDate: '2026-06-30',
    price: 6,
  },
];

async function loadReferences() {
  const cityNames = [...new Set(DEMO_EXHIBITIONS.map((item) => item.cityName))];
  const categoryNames = [...new Set(DEMO_EXHIBITIONS.map((item) => item.categoryName))];

  const [cityRows, categoryRows] = await Promise.all([
    db
      .select({ id: cities.id, name: cities.name })
      .from(cities)
      .where(inArray(cities.name, cityNames)),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(inArray(categories.name, categoryNames)),
  ]);

  const cityIds = new Map(cityRows.map((row) => [row.name, row.id]));
  const categoryIds = new Map(categoryRows.map((row) => [row.name, row.id]));

  const missingCities = cityNames.filter((name) => !cityIds.has(name));
  if (missingCities.length > 0) {
    throw new Error(
      `В таблице cities нет городов: ${missingCities.join(', ')}. ` +
        'Сначала выполните pnpm --filter server import:cities',
    );
  }

  const missingCategories = categoryNames.filter((name) => !categoryIds.has(name));
  if (missingCategories.length > 0) {
    throw new Error(
      `В таблице categories нет категорий: ${missingCategories.join(', ')}. ` +
        'Сначала выполните pnpm --filter server db:seed',
    );
  }

  return { cityIds, categoryIds };
}

/** Уже существующие выставки: повторный запуск не создаёт дубликатов. */
async function existingKeys() {
  const rows = await db
    .select({ title: exhibitions.title, cityId: exhibitions.cityId })
    .from(exhibitions)
    .where(
      inArray(
        exhibitions.title,
        DEMO_EXHIBITIONS.map((item) => item.title),
      ),
    );
  return new Set(rows.map((row) => `${row.cityId}|${row.title}`));
}

async function main() {
  try {
    const { cityIds, categoryIds } = await loadReferences();
    const existing = await existingKeys();

    const rows = DEMO_EXHIBITIONS.filter(
      (item) => !existing.has(`${cityIds.get(item.cityName)}|${item.title}`),
    ).map((item) => ({
      title: item.title,
      description: item.description,
      categoryId: categoryIds.get(item.categoryName),
      cityId: cityIds.get(item.cityName),
      address: item.address,
      lat: item.lat,
      lng: item.lng,
      startDate: item.startDate,
      endDate: item.endDate,
      price: item.price,
      // NULL - обложки нет, клиент покажет заглушку (ExhibitionCover).
      imageUrl: null,
    }));

    const cleared = await db
      .update(exhibitions)
      .set({ imageUrl: null })
      .where(
        and(
          inArray(
            exhibitions.title,
            DEMO_EXHIBITIONS.map((item) => item.title),
          ),
          isNotNull(exhibitions.imageUrl),
        ),
      )
      .returning({ id: exhibitions.id });
    if (cleared.length > 0) {
      logger.info(`Обложки заменены заглушками: ${cleared.length}`);
    }

    if (rows.length === 0) {
      logger.info('Демонстрационные выставки уже есть - пропускаем');
      return;
    }

    const inserted = await db.insert(exhibitions).values(rows).returning({ id: exhibitions.id });
    logger.info(
      `Демонстрационные выставки: добавлено ${inserted.length} из ${DEMO_EXHIBITIONS.length}`,
    );
  } finally {
    // Закрываем пул, иначе процесс не завершится: открытые соединения держат его живым.
    await pool.end();
  }
}

main().catch((error) => {
  logger.error({ err: error }, 'Ошибка добавления демонстрационных выставок');
  process.exitCode = 1;
});
