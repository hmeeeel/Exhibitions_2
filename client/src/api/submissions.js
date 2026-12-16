import { API_ROUTES } from '@app/shared';
import { request, withQuery } from './http';

/** Подача заявки. 403 EMAIL_NOT_VERIFIED и 409 TOO_MANY_PENDING обрабатывает страница. */
export async function createSubmission(input) {
  const { submission } = await request('POST', API_ROUTES.SUBMISSIONS.CREATE, input);
  return submission;
}

/** Мои заявки, сначала новые. */
export function fetchMySubmissions(params) {
  return request('GET', withQuery(API_ROUTES.ME.SUBMISSIONS, params));
}
