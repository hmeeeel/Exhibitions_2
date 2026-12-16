import { API_ROUTES, buildPath } from '@app/shared';
import { request, withQuery } from './http';

const ROUTES = API_ROUTES.ADMIN;

export function fetchStats() {
  return request('GET', ROUTES.STATS);
}

export function fetchAdminSubmissions(params) {
  return request('GET', withQuery(ROUTES.SUBMISSIONS, params));
}

export async function fetchAdminSubmission(id) {
  const { submission } = await request('GET', buildPath(ROUTES.SUBMISSION, { id }));
  return submission;
}

export async function approveSubmission(id) {
  const { exhibition } = await request('POST', buildPath(ROUTES.SUBMISSION_APPROVE, { id }));
  return exhibition;
}

export async function rejectSubmission(id, reason) {
  const { submission } = await request('POST', buildPath(ROUTES.SUBMISSION_REJECT, { id }), {
    reason,
  });
  return submission;
}

export function fetchAdminExhibitions(params) {
  return request('GET', withQuery(ROUTES.EXHIBITIONS, params));
}

export async function createExhibition(input) {
  const { exhibition } = await request('POST', ROUTES.EXHIBITIONS, input);
  return exhibition;
}

export async function updateExhibition(id, input) {
  const { exhibition } = await request('PATCH', buildPath(ROUTES.EXHIBITION, { id }), input);
  return exhibition;
}

export function deleteExhibition(id) {
  return request('DELETE', buildPath(ROUTES.EXHIBITION, { id }));
}

export function fetchAdminUsers(params) {
  return request('GET', withQuery(ROUTES.USERS, params));
}

export async function updateUser(id, input) {
  const { user } = await request('PATCH', buildPath(ROUTES.USER, { id }), input);
  return user;
}

export function deleteUser(id) {
  return request('DELETE', buildPath(ROUTES.USER, { id }));
}
