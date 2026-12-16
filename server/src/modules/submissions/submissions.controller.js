import { getAuthUser } from '../../common/middleware/authRequired.js';
import * as submissionsService from './submissions.service.js';

export async function create(req, res) {
  const { body } = req.valid;
  const submission = await submissionsService.createSubmission(getAuthUser(req).id, body);
  res.status(201).json({ submission });
}

export async function listMine(req, res) {
  const { query } = req.valid;
  const page = await submissionsService.listMySubmissions(getAuthUser(req).id, query);
  res.json(page);
}
