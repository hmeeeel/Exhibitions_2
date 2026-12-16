import { getAuthUser } from '../../common/middleware/authRequired.js';
import * as savedService from './saved.service.js';

export async function list(req, res) {
  const { query } = req.valid;
  const page = await savedService.listSaved(getAuthUser(req).id, query);
  res.json(page);
}

export async function add(req, res) {
  const { body } = req.valid;
  await savedService.addSaved(getAuthUser(req).id, body.exhibitionId);
  res.status(201).json({ exhibitionId: body.exhibitionId });
}

export async function remove(req, res) {
  const { params } = req.valid;
  await savedService.removeSaved(getAuthUser(req).id, params.exhibitionId);
  res.status(204).end();
}
