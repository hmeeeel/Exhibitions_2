import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { logger } from '../common/logger.js';
import { config } from '../config.js';
import * as schema from './schema.js';

export const pool = new Pool({ connectionString: config.DATABASE_URL });

// Ошибка простаивающего соединения (например, БД перезапустилась) приходит событием пула.
// Без обработчика Node.js завершил бы процесс; здесь мы только пишем в журнал,
// а следующий запрос получит новое соединение
pool.on('error', (error) => {
  logger.error({ err: error }, 'Ошибка соединения с PostgreSQL в пуле');
});

// schema передаётся, чтобы Drizzle знал таблицы и связи.
export const db = drizzle(pool, { schema });
