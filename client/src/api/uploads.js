import { API_ROUTES } from '@app/shared';
import { request } from './http';

export async function uploadImage(file) {
  const { url } = await request('POST', API_ROUTES.UPLOADS.IMAGES, file);
  return url;
}
