// Ключи TanStack Query - в одном месте, чтобы инвалидация (invalidateQueries) и чтение кэша
// всегда использовали одинаковые ключи. Новые ключи добавляются здесь вместе с новыми запросами.
//
// Ключи построены «деревом»: invalidateQueries({ queryKey: queryKeys.exhibitions.all })
// обновит все запросы, ключ которых начинается с ['exhibitions'] (каталог, карточки, личный список).

export const queryKeys = {
  /** Текущий пользователь (GET /api/auth/me); значение null - гость. */
  me: ['auth', 'me'],
  /** Подтверждение адреса по токену из письма (запрос идемпотентный, поэтому - через useQuery). */
  verifyEmail: (token) => ['auth', 'verify-email', token],

  categories: ['categories'],
  /** Все запросы городов (список для фильтра и отдельный город с контуром). */
  citiesAll: ['cities'],
  cities: (withExhibitions) => ['cities', { withExhibitions }],
  city: (id) => ['cities', id],

  // Всё, где есть карточки выставок с полем isSaved, лежит под общим префиксом ['exhibitions']:
  // кнопка «В мой список» оптимистично меняет isSaved сразу во всех этих запросах.
  exhibitions: {
    all: ['exhibitions'],
    list: (params) => ['exhibitions', 'list', params],
    map: (params) => ['exhibitions', 'map', params],
    detail: (id) => ['exhibitions', 'detail', id],
    saved: (params) => ['exhibitions', 'saved', params],
  },

  /** Все запросы «мои заявки» (для обновления после подачи новой). */
  mySubmissionsAll: ['submissions', 'mine'],
  mySubmissions: (params) => ['submissions', 'mine', params],
  subscriptions: ['subscriptions'],

  notifications: {
    all: ['notifications'],
    list: (params) => ['notifications', 'list', params],
    /** Только счётчик непрочитанных для колокольчика в шапке. */
    unreadCount: ['notifications', 'unreadCount'],
  },

  admin: {
    all: ['admin'],
    stats: ['admin', 'stats'],
    /** Все страницы таблицы заявок и все карточки заявок. */
    submissionsAll: ['admin', 'submissions'],
    submissionAll: ['admin', 'submission'],
    exhibitionsAll: ['admin', 'exhibitions'],
    usersAll: ['admin', 'users'],
    submissions: (params) => ['admin', 'submissions', params],
    submission: (id) => ['admin', 'submission', id],
    exhibitions: (params) => ['admin', 'exhibitions', params],
    users: (params) => ['admin', 'users', params],
  },
};
