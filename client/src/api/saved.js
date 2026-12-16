import { API_ROUTES, buildPath } from '@app/shared';
import { request, withQuery } from './http';

export function fetchSaved(params) {
  return request('GET', withQuery(API_ROUTES.ME.SAVED, params));
}

export async function saveExhibition(exhibitionId) {
  await request('POST', API_ROUTES.ME.SAVED, { exhibitionId });
}

export function unsaveExhibition(exhibitionId) {
  return request('DELETE', buildPath(API_ROUTES.ME.SAVED_ITEM, { exhibitionId }));
}
