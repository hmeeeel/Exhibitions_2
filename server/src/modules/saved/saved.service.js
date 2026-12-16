import { ERROR_CODES, LIVE_SCOPES } from '@app/shared';
import { AppError } from '../../common/AppError.js';
import { publishChange } from '../../ws/notificationHub.js';
import * as exhibitionsService from '../exhibitions/exhibitions.service.js';
import * as savedRepo from './saved.repo.js';

/** Страница сохранённых выставок; список читает модуль выставок (представление v_exhibition_cards). */
export function listSaved(userId, query) {
  return exhibitionsService.listSaved(userId, query.page, query.limit);
}

/** Личный список изменился: другие вкладки пользователя и рейтинг «чаще сохраняют» в сводке. */
function publishSavedChanged(userId) {
  publishChange({ userId }, [LIVE_SCOPES.EXHIBITIONS]);
  publishChange('admins', [LIVE_SCOPES.ADMIN_STATS]);
}

export async function addSaved(userId, exhibitionId) {
  // Без проверки несуществующая выставка дала бы ошибку внешнего ключа (400), а по ТЗ нужен 404.
  await exhibitionsService.ensureExhibitionExists(exhibitionId);
  await savedRepo.insertSaved(userId, exhibitionId);
  publishSavedChanged(userId);
}

export async function removeSaved(userId, exhibitionId) {
  const found = await savedRepo.deleteSaved(userId, exhibitionId);
  if (!found) throw new AppError(404, ERROR_CODES.NOT_FOUND);
  publishSavedChanged(userId);
}
