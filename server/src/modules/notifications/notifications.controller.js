import { getAuthUser } from '../../common/middleware/authRequired.js';
import * as notificationsService from './notifications.service.js';

export async function list(req, res) {
  const { query } = req.valid;
  const page = await notificationsService.listNotifications(getAuthUser(req).id, query);
  res.json(page);
}

export async function markRead(req, res) {
  const { params } = req.valid;
  await notificationsService.markRead(getAuthUser(req).id, params.id);
  res.status(204).end();
}

export async function markAllRead(req, res) {
  await notificationsService.markAllRead(getAuthUser(req).id);
  res.status(204).end();
}
