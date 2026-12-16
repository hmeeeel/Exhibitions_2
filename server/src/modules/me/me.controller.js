import { getAuthUser } from '../../common/middleware/authRequired.js';
import { setSessionCookies } from '../auth/cookies.js';
import * as meService from './me.service.js';

export async function updateProfile(req, res) {
  const { body } = req.valid;
  const { user, session } = await meService.updateProfile(getAuthUser(req), body);
  // Пароль сменён: старые токены отозваны, этому устройству - новая сессия.
  if (session) setSessionCookies(res, session);
  res.json({ user });
}
