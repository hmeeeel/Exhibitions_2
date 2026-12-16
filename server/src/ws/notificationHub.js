// Хаб WebSocket (ТЗ п. 4.5.5): уведомления о новых выставках и живые обновления данных.
// Канал односторонний: сервер сообщает о событиях, сообщения клиента игнорируются.
//  - notification.created - новое уведомление конкретному пользователю;
//  - data.changed - какие области данных изменились (LIVE_SCOPES); клиент сам перезапрашивает
//    только эти данные, страница не перезагружается.
// Источник истины - БД: после переподключения клиент запрашивает данные заново,
// поэтому хаб ничего не хранит для отключённых.
//
// Подключиться может и гость (без cookie): ему приходят только общие изменения (каталог, города).
// Сервисы зависят только от функций publishNotifications, publishChange и disconnectUser,
// а не от библиотеки ws напрямую (SOLID - D).
import {
  COOKIE_NAMES,
  ROLES,
  WS_MAX_MISSED_PONGS,
  WS_PING_INTERVAL_MS,
  WS_ROUTE,
} from '@app/shared';
import { WebSocketServer } from 'ws';
import { logger } from '../common/logger.js';
import { config } from '../config.js';
import { authenticateAccessToken } from '../modules/auth/auth.service.js';

/** Сообщение одному пользователю. */

/** Кому отправить изменение: всем (и гостям), только администраторам или одному пользователю. */

// Реестр соединений пользователей: у пользователя может быть несколько вкладок и устройств.
const connections = new Map();
// Все открытые соединения (и гостей) - для рассылки изменений.
const sockets = new Map();
// Сколько ping подряд соединение оставило без ответа (pong).
const missedPongs = new Map();

// noServer: true - сервер WebSocket не слушает порт сам; рукопожатие проверяем вручную
// в обработчике upgrade общего HTTP-сервера.
const wss = new WebSocketServer({ noServer: true });

let pingTimer;

// ===== Рукопожатие =====

/**
 * Значение cookie из заголовка Cookie: 'a=1; access_token=xyz' - 'xyz'.
 * Для WebSocket нет Express и cookie-parser, поэтому разбираем заголовок сами.
 */
function readCookie(header, name) {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() !== name) continue;
    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value; // в значении «%» без двух цифр - отдаём как есть, проверку токена оно не пройдёт
    }
  }
  return undefined;
}

/** Отказ в рукопожатии: HTTP-ответ прямо в сокет и закрытие соединения. */
function rejectUpgrade(socket, status, reason) {
  socket.write(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
  socket.destroy();
}

/** Путь запроса без строки query: '/ws?x=1' - '/ws'. */
function pathnameOf(req) {
  return new URL(req.url ?? '/', 'http://localhost').pathname;
}

/**
 * Проверка рукопожатия: путь /ws, Origin из CLIENT_ORIGINS и, если есть cookie, действующий
 * access-токен (та же функция, что в authRequired: пользователь не заблокирован и существует).
 * Без cookie - гость. С недействительной cookie - 401: клиент обновит сессию и подключится снова,
 * а не останется молча «гостем» без своих уведомлений.
 */
async function handleUpgrade(req, socket, head) {
  if (pathnameOf(req) !== WS_ROUTE) {
    rejectUpgrade(socket, 404, 'Not Found');
    return;
  }
  const origin = req.headers.origin;
  if (!origin || !config.CLIENT_ORIGINS.includes(origin)) {
    rejectUpgrade(socket, 401, 'Unauthorized');
    return;
  }

  const token = readCookie(req.headers.cookie, COOKIE_NAMES.access);
  if (!token) {
    wss.handleUpgrade(req, socket, head, (ws) =>
      registerConnection({ userId: null, isAdmin: false }, ws),
    );
    return;
  }

  let info;
  try {
    const user = await authenticateAccessToken(token);
    if (!user) {
      rejectUpgrade(socket, 401, 'Unauthorized');
      return;
    }
    info = { userId: user.id, isAdmin: user.role === ROLES.ADMIN };
  } catch (error) {
    // Например, БД недоступна. Клиент переподключится позже.
    logger.error({ err: error }, 'Ошибка проверки WebSocket-рукопожатия');
    rejectUpgrade(socket, 503, 'Service Unavailable');
    return;
  }

  wss.handleUpgrade(req, socket, head, (ws) => registerConnection(info, ws));
}

// ===== Реестр соединений =====

function registerConnection(info, ws) {
  const { userId } = info;
  sockets.set(ws, info);
  if (userId !== null) {
    const userSockets = connections.get(userId) ?? new Set();
    userSockets.add(ws);
    connections.set(userId, userSockets);
  }
  missedPongs.set(ws, 0);

  ws.on('pong', () => missedPongs.set(ws, 0));
  // Сообщения клиента не обрабатываются (канал односторонний).
  ws.on('close', () => removeConnection(userId, ws));
  ws.on('error', (error) => {
    logger.warn({ err: error, userId }, 'Ошибка WebSocket-соединения');
  });
}

function removeConnection(userId, ws) {
  missedPongs.delete(ws);
  sockets.delete(ws);
  if (userId === null) return;
  const userSockets = connections.get(userId);
  if (!userSockets) return;
  userSockets.delete(ws);
  if (userSockets.size === 0) connections.delete(userId);
}

/**
 * Проверка «живости»: каждые WS_PING_INTERVAL_MS отправляем ping.
 * Соединение, не ответившее на WS_MAX_MISSED_PONGS ping подряд, закрывается
 * (событие close удалит его из реестра).
 */
function pingAll() {
  for (const [ws, missed] of missedPongs) {
    if (missed >= WS_MAX_MISSED_PONGS) {
      ws.terminate();
      continue;
    }
    missedPongs.set(ws, missed + 1);
    ws.ping();
  }
}

// ===== Публичные функции =====

/** Подключает хаб к HTTP-серверу: рукопожатие на пути WS_ROUTE и периодический ping. */
export function attachNotificationHub(server) {
  server.on('upgrade', (req, socket, head) => {
    void handleUpgrade(req, socket, head);
  });
  pingTimer = setInterval(pingAll, WS_PING_INTERVAL_MS);
}

/**
 * Отправляет уведомления открытым соединениям получателей.
 * Если у получателя нет открытых соединений, ничего не делает: уведомление уже лежит в БД.
 */
export function publishNotifications(deliveries) {
  for (const { userId, message } of deliveries) {
    const userSockets = connections.get(userId);
    if (!userSockets) continue;
    const text = JSON.stringify(message);
    for (const ws of userSockets) {
      if (ws.readyState === ws.OPEN) ws.send(text);
    }
  }
}

/** Соединения, которым адресовано изменение. */
function socketsFor(audience) {
  if (audience === 'all') return [...sockets.keys()];
  if (audience === 'admins') {
    return [...sockets].filter(([, info]) => info.isAdmin).map(([ws]) => ws);
  }
  return [...(connections.get(audience.userId) ?? [])];
}

/**
 * Живое обновление: сообщает открытым соединениям, какие данные изменились.
 * Вызывать после фиксации транзакции - иначе клиент может перечитать ещё старые данные.
 */
export function publishChange(audience, scopes) {
  const message = { type: 'data.changed', scopes };
  const text = JSON.stringify(message);
  for (const ws of socketsFor(audience)) {
    if (ws.readyState === ws.OPEN) ws.send(text);
  }
}

/** Закрывает все соединения пользователя (блокировка или удаление администратором). */
export function disconnectUser(userId) {
  const userSockets = connections.get(userId);
  if (!userSockets) return;
  // Копия множества: обработчик close удаляет элементы из оригинала во время обхода.
  for (const ws of [...userSockets]) ws.terminate();
  connections.delete(userId);
}

/** Остановка сервера: закрыть все соединения и таймер ping. */
export function closeNotificationHub() {
  if (pingTimer) clearInterval(pingTimer);
  for (const ws of missedPongs.keys()) ws.terminate();
  connections.clear();
  sockets.clear();
  missedPongs.clear();
  wss.close();
}
