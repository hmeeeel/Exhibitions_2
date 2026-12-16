import { getAuthUser } from '../../common/middleware/authRequired.js';
import * as subscriptionsService from './subscriptions.service.js';

export async function list(req, res) {
  const items = await subscriptionsService.listSubscriptions(getAuthUser(req).id);
  res.json({ items });
}

export async function create(req, res) {
  const { body } = req.valid;
  const subscription = await subscriptionsService.createSubscription(getAuthUser(req).id, body);
  res.status(201).json({ subscription });
}

export async function remove(req, res) {
  const { params } = req.valid;
  await subscriptionsService.deleteSubscription(getAuthUser(req).id, params.id);
  res.status(204).end();
}
