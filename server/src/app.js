// Создание Express-приложения. Порядок middleware важен (ТЗ п. 4.5.6) - каждый следующий
// рассчитывает на работу предыдущего.
import { API_ROUTES, ERROR_CODES, MAX_BODY_SIZE } from '@app/shared';
import cookieParser from 'cookie-parser';
import express from 'express';
import { pinoHttp } from 'pino-http';
import { AppError } from './common/AppError.js';
import { errorHandler } from './common/errorHandler.js';
import { logger } from './common/logger.js';
import { checkOrigin } from './common/middleware/checkOrigin.js';
import { requestId } from './common/middleware/requestId.js';
import { adminRouter } from './modules/admin/admin.routes.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { citiesRouter } from './modules/cities/cities.routes.js';
import { exhibitionsRouter } from './modules/exhibitions/exhibitions.routes.js';
import { meRouter } from './modules/me/me.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { savedRouter } from './modules/saved/saved.routes.js';
import { submissionsRouter } from './modules/submissions/submissions.routes.js';
import { subscriptionsRouter } from './modules/subscriptions/subscriptions.routes.js';
import { uploadsRouter } from './modules/uploads/uploads.routes.js';

export function createApp() {
  const app = express();

  // Не сообщаем в заголовке X-Powered-By, что сервер написан на Express.
  app.disable('x-powered-by');

  // 1. Идентификатор запроса - первым, чтобы он был у всех записей журнала.
  app.use(requestId);

  // 2. Журнал запросов. Идентификатор берём уже присвоенный (req.id).
  app.use(
    pinoHttp({
      logger,
      genReqId: (req) => req.id,
      // Уровень записи по статусу ответа: 5xx - ошибка, 4xx - предупреждение.
      customLogLevel: (_req, res, error) => {
        if (error || res.statusCode >= 500) return 'error';
        if (res.statusCode >= 400) return 'warn';
        return 'info';
      },
    }),
  );

  // 3. Разбор JSON-тела; тело больше MAX_BODY_SIZE - ошибка 413.
  app.use(express.json({ limit: MAX_BODY_SIZE }));

  // 4. Разбор cookie (в них access- и refresh-токены).
  app.use(cookieParser());

  // 5. Защита от CSRF для запросов, изменяющих данные.
  app.use(checkOrigin);

  // 6. Маршруты модулей. Пути внутри роутеров полные (из API_ROUTES), поэтому роутеры
  // подключаются без префикса.
  // Проверка, что сервер запущен и отвечает.
  app.get(API_ROUTES.HEALTH, (_req, res) => {
    res.json({ status: 'ok' });
  });
  app.use(authRouter);
  app.use(meRouter);
  app.use(exhibitionsRouter);
  app.use(categoriesRouter);
  app.use(citiesRouter);
  app.use(savedRouter);
  app.use(submissionsRouter);
  app.use(subscriptionsRouter);
  app.use(notificationsRouter);
  app.use(adminRouter);
  app.use(uploadsRouter);

  // 7. Неизвестный маршрут - 404 в общем формате ошибок.
  app.use(() => {
    throw new AppError(404, ERROR_CODES.NOT_FOUND);
  });

  // 8. Обработчик ошибок - последним.
  app.use(errorHandler);

  return app;
}
