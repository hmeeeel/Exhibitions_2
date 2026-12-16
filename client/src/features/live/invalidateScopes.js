// Живые обновления: какая область данных (LIVE_SCOPES) каким запросам TanStack Query соответствует.
// invalidateQueries помечает эти запросы устаревшими и сразу перезапрашивает только те,
// что сейчас на экране; остальные обновятся, когда их откроют. Страница не перезагружается,
// а соседние блоки (фильтры, карта, шапка) не трогаются.
import { LIVE_SCOPES } from '@app/shared';
import { queryKeys } from '../../api/queryKeys';

const SCOPE_QUERY_KEYS = {
  [LIVE_SCOPES.EXHIBITIONS]: [queryKeys.exhibitions.all],
  [LIVE_SCOPES.CITIES]: [queryKeys.citiesAll],
  [LIVE_SCOPES.MY_SUBMISSIONS]: [queryKeys.mySubmissionsAll],
  [LIVE_SCOPES.SUBSCRIPTIONS]: [queryKeys.subscriptions],
  [LIVE_SCOPES.NOTIFICATIONS]: [queryKeys.notifications.all],
  [LIVE_SCOPES.ME]: [queryKeys.me],
  [LIVE_SCOPES.ADMIN_STATS]: [queryKeys.admin.stats],
  [LIVE_SCOPES.ADMIN_SUBMISSIONS]: [queryKeys.admin.submissionsAll, queryKeys.admin.submissionAll],
  [LIVE_SCOPES.ADMIN_EXHIBITIONS]: [queryKeys.admin.exhibitionsAll],
  [LIVE_SCOPES.ADMIN_USERS]: [queryKeys.admin.usersAll],
};

/** Обновляет данные перечисленных областей. Используется сокетом и после своих изменений. */
export function invalidateScopes(queryClient, scopes) {
  for (const scope of scopes) {
    for (const queryKey of SCOPE_QUERY_KEYS[scope]) {
      void queryClient.invalidateQueries({ queryKey });
    }
  }
}
