// Общий структурированный журнал приложения (pino). Каждая запись - JSON-объект с полями
// level, time, msg и контекстом (reqId, userId, err...), поэтому журнал легко искать и фильтровать.
//
// Записи уходят в два места («цели», targets) - pino обрабатывает их в отдельном потоке,
// чтобы запись на диск не тормозила обработку запросов:
//   1) консоль: в разработке - читаемый цветной вид (pino-pretty), в production - JSON-строки;
//   2) файл LOG_DIR/app.N.log (pino-roll): при достижении LOG_FILE_MAX_SIZE начинается новый файл,
//      хранятся LOG_FILES_KEEP_COUNT старых файлов, более старые удаляются.
//

import { resolve } from 'node:path';
import { LOG_FILE_MAX_SIZE, LOG_FILE_NAME, LOG_FILES_KEEP_COUNT } from '@app/shared';
import pino from 'pino';
import { config, isProduction } from '../config.js';

const SECRET_PATHS = [
  'req.headers.cookie',
  'req.headers.authorization',
  'res.headers["set-cookie"]',
  '*.password',
  '*.newPassword',
  '*.currentPassword',
  '*.passwordHash',
  '*.token',
  '*.SMTP_PASS',
];

const STDOUT = 1;

const consoleTarget = isProduction
  ? {
      target: 'pino/file',
      level: config.LOG_LEVEL,
      options: { destination: STDOUT },
    }
  : {
      target: 'pino-pretty',
      level: config.LOG_LEVEL,
      options: { translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname' },
    };

const fileTarget = {
  target: 'pino-roll',
  level: config.LOG_LEVEL,
  options: {
    file: resolve(config.LOG_DIR, LOG_FILE_NAME),
    size: LOG_FILE_MAX_SIZE,
    limit: { count: LOG_FILES_KEEP_COUNT },
    mkdir: true,
  },
};

export const logger = pino({
  level: config.LOG_LEVEL,
  redact: { paths: SECRET_PATHS, censor: '[скрыто]' },
  transport: { targets: [consoleTarget, fileTarget] },
});
