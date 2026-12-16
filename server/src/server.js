// Точка входа сервера: HTTP-сервер с Express-приложением и WebSocket-уведомлениями
// на том же порту (путь WS_ROUTE, ТЗ п. 4.5.5).
import { createServer } from 'node:http';
import { SHUTDOWN_TIMEOUT_MS } from '@app/shared';
import { createApp } from './app.js';
import { logger } from './common/logger.js';
import { config } from './config.js';
import { pool } from './db/client.js';
import { attachNotificationHub, closeNotificationHub } from './ws/notificationHub.js';

// Коды завершения процесса: 0 - штатная остановка, 1 - остановка из-за ошибки.
const EXIT_OK = 0;
const EXIT_FAILURE = 1;

const server = createServer(createApp());
attachNotificationHub(server);

server.listen(config.PORT, () => {
  logger.info(`Сервер запущен: http://localhost:${config.PORT} (${config.NODE_ENV})`);
});

// Ошибка самого HTTP-сервера (например, порт занят другим процессом) - продолжать бессмысленно.
server.on('error', (error) => {
  logger.fatal({ err: error }, 'Ошибка HTTP-сервера');
  shutdown(EXIT_FAILURE);
});

let isShuttingDown = false;

/**
 * Корректная остановка: перестаём принимать новые запросы, дожидаемся текущих,
 * закрываем соединения с БД и только потом выходим. Вызывается по сигналу (Ctrl+C,
 * команда остановки от системы) и при непойманной ошибке (с кодом EXIT_FAILURE).
 */
function shutdown(exitCode) {
  // Повторный сигнал или вторая ошибка во время остановки не должны запускать её заново.
  if (isShuttingDown) return;
  isShuttingDown = true;

  // Если какой-то запрос завис, не ждём вечно. unref - таймер сам не держит процесс живым.
  setTimeout(() => {
    logger.error(`Остановка заняла больше ${SHUTDOWN_TIMEOUT_MS} мс - принудительный выход`);
    process.exit(exitCode);
  }, SHUTDOWN_TIMEOUT_MS).unref();

  // WebSocket-соединения сами не завершаются: без их закрытия server.close ждал бы бесконечно.
  closeNotificationHub();
  server.close(async () => {
    await pool.end();
    logger.info('Сервер остановлен');
    // pino пишет журнал в отдельном потоке и сам дописывает записи при выходе из процесса.
    process.exit(exitCode);
  });
}

function onSignal(signal) {
  logger.info(`Получен ${signal}, сервер останавливается`);
  shutdown(EXIT_OK);
}

process.on('SIGINT', onSignal);
process.on('SIGTERM', onSignal);

// Ошибка, которую не поймал ни один обработчик. Ошибки запросов сюда не попадают - их ловит
// errorHandler (Express 5 сам передаёт ему отклонённые промисы). Если ошибка дошла до этого места,
// состояние процесса неизвестно: записываем её в журнал и корректно перезапускаемся
// (перезапуск - забота внешнего менеджера процессов или разработчика).
process.on('uncaughtException', (error) => {
  logger.fatal({ err: error }, 'Непойманное исключение - сервер останавливается');
  shutdown(EXIT_FAILURE);
});

process.on('unhandledRejection', (reason) => {
  logger.fatal({ err: reason }, 'Необработанное отклонение промиса - сервер останавливается');
  shutdown(EXIT_FAILURE);
});
