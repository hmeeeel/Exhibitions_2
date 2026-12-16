import { ERROR_CODES } from '@app/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ApiError } from '../../api/http';
import { queryKeys } from '../../api/queryKeys';
import { saveExhibition, unsaveExhibition } from '../../api/saved';
import { showApiError } from '../errors/showApiError';

function isCardsPage(data) {
  return typeof data === 'object' && data !== null && 'items' in data && Array.isArray(data.items);
}

function isExhibitionResponse(data) {
  return typeof data === 'object' && data !== null && 'id' in data && 'description' in data;
}

/**
 * Новое значение isSaved в данных одного запроса из кэша. Под ключом ['exhibitions']
 * лежат два вида данных: страницы карточек (каталог, личный список) и выставка целиком (карточка).
 */
function withSavedFlag(data, exhibitionId, isSaved) {
  if (isCardsPage(data)) {
    return {
      ...data,
      items: data.items.map((item) => (item.id === exhibitionId ? { ...item, isSaved } : item)),
    };
  }
  if (isExhibitionResponse(data) && data.id === exhibitionId) return { ...data, isSaved };
  return data;
}

// Ключ личного списка: ['exhibitions', 'saved', params] (см. queryKeys.exhibitions.saved).
const SAVED_KEY_PART = 'saved';

/**
 * Новые данные запроса из кэша. В личном списке убранная выставка сразу исчезает со страницы,
 * в остальных запросах (каталог, карточка) меняется только признак isSaved.
 */
function updateCachedData(key, data, exhibitionId, save) {
  if (key[1] === SAVED_KEY_PART && !save && isCardsPage(data)) {
    const items = data.items.filter((item) => item.id !== exhibitionId);
    return {
      ...data,
      items,
      total: data.total - (data.items.length - items.length),
    };
  }
  return withSavedFlag(data, exhibitionId, save);
}

/** Запрос к серверу. Повтор (уже в списке / уже убрана) - это желаемое состояние, а не ошибка. */
async function toggleSaved({ exhibitionId, save }) {
  try {
    if (save) await saveExhibition(exhibitionId);
    else await unsaveExhibition(exhibitionId);
  } catch (error) {
    const alreadyDone =
      error instanceof ApiError &&
      (save ? error.code === ERROR_CODES.ALREADY_SAVED : error.code === ERROR_CODES.NOT_FOUND);
    if (!alreadyDone) throw error;
  }
}

export function useToggleSaved() {
  const queryClient = useQueryClient();
  const scope = { queryKey: queryKeys.exhibitions.all };

  return useMutation({
    mutationFn: toggleSaved,
    onMutate: async ({ exhibitionId, save }) => {
      // Останавливаем загрузки, которые идут сейчас: их ответ затёр бы оптимистичное значение.
      await queryClient.cancelQueries(scope);
      const snapshot = queryClient.getQueriesData(scope);
      for (const [key, data] of snapshot) {
        queryClient.setQueryData(key, updateCachedData(key, data, exhibitionId, save));
      }
      return { snapshot };
    },
    onError: (error, _variables, context) => {
      // Откат: возвращаем каждый запрос в кэше к сохранённому виду.
      for (const [key, data] of context?.snapshot ?? []) queryClient.setQueryData(key, data);
      showApiError(error);
    },
    // В любом случае перезапрашиваем данные: изменились savedCount и состав личного списка.
    onSettled: () => queryClient.invalidateQueries(scope),
  });
}
