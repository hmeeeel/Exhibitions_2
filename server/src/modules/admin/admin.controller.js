import { getAuthUser } from '../../common/middleware/authRequired.js';
import * as exhibitionsService from '../exhibitions/exhibitions.service.js';
import * as submissionsService from '../submissions/submissions.service.js';
import * as adminService from './admin.service.js';

export async function getStats(_req, res) {
  const stats = await adminService.getStats();
  res.json(stats);
}

export async function listSubmissions(req, res) {
  const { query } = req.valid;
  const page = await submissionsService.listForAdmin(query);
  res.json(page);
}

export async function getSubmission(req, res) {
  const { params } = req.valid;
  const submission = await submissionsService.getForAdmin(params.id);
  res.json({ submission });
}

export async function approveSubmission(req, res) {
  const { params } = req.valid;
  const exhibition = await submissionsService.approveSubmission(params.id, getAuthUser(req).id);
  res.json({ exhibition });
}

export async function rejectSubmission(req, res) {
  const { params, body } = req.valid;
  const submission = await submissionsService.rejectSubmission(
    params.id,
    getAuthUser(req).id,
    body.reason,
  );
  res.json({ submission });
}

export async function listExhibitions(req, res) {
  const { query } = req.valid;
  const page = await exhibitionsService.listForAdmin(query);
  res.json(page);
}

export async function createExhibition(req, res) {
  const { body } = req.valid;
  const exhibition = await exhibitionsService.createExhibition(body);
  res.status(201).json({ exhibition });
}

export async function updateExhibition(req, res) {
  const { params, body } = req.valid;
  const exhibition = await exhibitionsService.updateExhibition(params.id, body);
  res.json({ exhibition });
}

export async function deleteExhibition(req, res) {
  const { params } = req.valid;
  await exhibitionsService.deleteExhibition(params.id);
  res.status(204).end();
}

export async function listUsers(req, res) {
  const { query } = req.valid;
  const page = await adminService.listUsers(query);
  res.json(page);
}

export async function updateUser(req, res) {
  const { params, body } = req.valid;
  const user = await adminService.updateUser(params.id, getAuthUser(req).id, body);
  res.json({ user });
}

export async function deleteUser(req, res) {
  const { params } = req.valid;
  await adminService.deleteUser(params.id, getAuthUser(req).id);
  res.status(204).end();
}
