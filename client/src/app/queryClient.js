import { MutationCache, QueryClient } from '@tanstack/react-query';
import { ApiError } from '../api/http';
import { showApiError } from '../features/errors/showApiError';

const CLIENT_ERROR_MIN = 400;
const SERVER_ERROR_MIN = 500;
const MAX_RETRIES = 1;

function shouldRetry(failureCount, error) {
  if (
    error instanceof ApiError &&
    error.status >= CLIENT_ERROR_MIN &&
    error.status < SERVER_ERROR_MIN
  ) {
    return false;
  }
  return failureCount < MAX_RETRIES;
}

// Общая обработка ошибок изменений (сохранить, отправить, удалить): если у мутации нет своего
// onError, ошибка показывается всплывающим сообщением, а не теряется молча.
// Формы, которым нужно подсветить поля (400 с details), задают свой onError с applyServerErrors.
// Ошибки загрузки данных (queries) здесь не показываются: их выводит ApiErrorView на месте содержимого.
const mutationCache = new MutationCache({
  onError: (error, _variables, _context, mutation) => {
    if (mutation.options.onError) return;
    showApiError(error);
  },
});

export const queryClient = new QueryClient({
  mutationCache,
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      // Данные обновляются при переходе между страницами, а не при каждом переключении вкладки браузера.
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: false,
    },
  },
});
