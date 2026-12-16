export const COUNTRY = {
  nameRu: 'Беларусь',
  wikidataId: 'Q184', // код страны в Wikidata (для импорта городов)
  osmCountryCode: 'by', // код страны в OpenStreetMap (для контуров)
  timezone: 'Europe/Minsk',
  currency: 'BYN',
  mapCenter: [27.5615, 53.9022],
  mapZoom: 6,
};

export const MAX_PENDING_SUBMISSIONS = 5;
export const MAX_SUBSCRIPTIONS = 20;
export const PAGE_DEFAULT = 1;
export const PAGE_SIZE_DEFAULT = 12;
export const PAGE_SIZE_MAX = 50;
export const MAP_MARKERS_MAX = 50;
export const TOP_SAVED_LIMIT = 5;
export const MAX_BODY_SIZE = '100kb';
export const IMPORT_CITIES_LIMIT = 500;

export const IMAGE_UPLOAD = {
  maxBytes: 5 * 1024 * 1024,
  maxSizeLabel: '5 МБ',
  types: { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' },
  orphanKeepHours: 24,
};

export const UPLOAD_RATE_LIMIT_MAX = 20;

export const RATE_LIMIT_MAX = 5;
export const RATE_LIMIT_WINDOW_MINUTES = 15;

export const ACCESS_TTL_MINUTES = 15;
export const REFRESH_TTL_DAYS = 30;
export const EMAIL_TOKEN_TTL_HOURS = 24;
export const RESET_TOKEN_TTL_MINUTES = 15;

export const REFRESH_RACE_SECONDS = 10;
export const REFRESH_TOKEN_BYTES = 32;
export const BCRYPT_COST = 12;

export const JWT_ALGORITHM = 'HS256';
export const TOKEN_PURPOSE = {
  VERIFY_EMAIL: 'verify-email',
  RESET_PASSWORD: 'reset-password',
};
export const COOKIE_NAMES = {
  access: 'access_token',
  refresh: 'refresh_token',
};
export const REQUEST_ID_PATTERN = /^[\w-]{1,100}$/;

export const SMTPS_PORT = 465;

export const MS_PER_SECOND = 1000;
export const MS_PER_MINUTE = 60 * MS_PER_SECOND;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

export const REVOKED_TOKENS_KEEP_DAYS = 7;
export const READ_NOTIFICATIONS_KEEP_DAYS = 90;

export const LOG_FILE_MAX_SIZE = '10m';
export const LOG_FILES_KEEP_COUNT = 5;
export const LOG_FILE_NAME = 'app';
export const SHUTDOWN_TIMEOUT_MS = 10_000;

export const WS_PING_INTERVAL_MS = 30_000;
export const WS_MAX_MISSED_PONGS = 2;
export const WS_RECONNECT_MS = 7_000;

export const LIVE_SCOPES = {
  EXHIBITIONS: 'exhibitions',
  CITIES: 'cities',
  MY_SUBMISSIONS: 'mySubmissions',
  SUBSCRIPTIONS: 'subscriptions',
  NOTIFICATIONS: 'notifications',
  ME: 'me',
  ADMIN_STATS: 'adminStats',
  ADMIN_SUBMISSIONS: 'adminSubmissions',
  ADMIN_EXHIBITIONS: 'adminExhibitions',
  ADMIN_USERS: 'adminUsers',
};

export const NOTICE_LONG_MS = 10_000;

export const WIKIDATA_SPARQL_URL = 'https://query.wikidata.org/sparql';
export const WIKIDATA_CITY_CLASS = 'Q515'; // «город» в Wikidata
export const NOMINATIM_SEARCH_URL = 'https://nominatim.openstreetmap.org/search';
export const NOMINATIM_DELAY_MS = 1100;
export const BOUNDARY_SIMPLIFY = {
  country: 0.01,
  city: 0.005,
};

export const ROLES = {
  USER: 'user',
  ADMIN: 'admin',
};

export const SUBMISSION_STATUS = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
};

export const SUBMISSION_FILTER_ALL = 'all';

export const EXHIBITION_SORT = {
  START_DATE: 'startDate',
  TITLE: 'title',
  SAVED_COUNT: 'savedCount',
};

export const SORT_ORDER = {
  ASC: 'asc',
  DESC: 'desc',
};

export const CATALOG_VIEW = {
  LIST: 'list',
  MAP: 'map',
};

export const DEFAULT_CATEGORIES = [
  'Живопись',
  'Скульптура',
  'Фотография',
  'Современное искусство',
  'Дизайн',
  'Архитектура',
  'История',
  'Наука и техника',
  'Ремёсла',
  'Мода',
];

export const FIELD_RULES = {
  email: { max: 254 },
  userName: { min: 2, max: 60 },
  password: { min: 8, max: 72 },
  passwordHash: { length: 60 },
  tokenHash: { length: 64 },
  categoryName: { max: 80 },
  cityName: { max: 80 },
  wikidataId: { max: 20 },
  title: { min: 3, max: 150 },
  description: { min: 20, max: 5000 },
  address: { min: 3, max: 200 },
  imageUrl: { max: 500 },
  lat: { min: -90, max: 90 },
  lng: { min: -180, max: 180 },
  price: { min: 0, max: 99_999_999.99, precision: 10, scale: 2 },
  rejectReason: { min: 5, max: 500 },
  searchQuery: { max: 100 },
};

export const VALIDATION_MESSAGES = {
  required: 'Обязательное поле',
  choose: 'Выберите значение',
  email: 'Введите корректный email',
  date: 'Введите дату в формате ГГГГ-ММ-ДД',
  url: 'Адрес должен начинаться с http:// или https://',
  tooShort: (min) => `Не короче ${min} символов`,
  tooLong: (max) => `Не длиннее ${max} символов`,
  range: (min, max) => `Значение от ${min} до ${max}`,
  datesOrder: 'Дата окончания не может быть раньше даты начала',
  endDateInPast: 'Выставка уже завершилась: дата окончания раньше сегодняшней',
  coordsPair: 'Укажите обе координаты или ни одной',
  addressOrPoint: 'Укажите площадку и адрес или отметьте место на карте',
  passwordPair: 'Для смены пароля укажите текущий и новый пароль',
  emptyPatch: 'Нет полей для изменения',
  subscriptionTarget: 'Выберите категорию или город',
  wrongCurrentPassword: 'Неверный текущий пароль',
  passwordsMismatch: 'Пароли не совпадают',
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_TOKEN: 'INVALID_TOKEN',
  INVALID_RESET_TOKEN: 'INVALID_RESET_TOKEN',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  REFRESH_RACE: 'REFRESH_RACE',
  FORBIDDEN: 'FORBIDDEN',
  USER_BLOCKED: 'USER_BLOCKED',
  EMAIL_NOT_VERIFIED: 'EMAIL_NOT_VERIFIED',
  CSRF_REJECTED: 'CSRF_REJECTED',
  NOT_FOUND: 'NOT_FOUND',
  EMAIL_TAKEN: 'EMAIL_TAKEN',
  ALREADY_SAVED: 'ALREADY_SAVED',
  ALREADY_SUBSCRIBED: 'ALREADY_SUBSCRIBED',
  SUBSCRIPTION_LIMIT: 'SUBSCRIPTION_LIMIT',
  TOO_MANY_PENDING: 'TOO_MANY_PENDING',
  ALREADY_PROCESSED: 'ALREADY_PROCESSED',
  ALREADY_VERIFIED: 'ALREADY_VERIFIED',
  CANNOT_MODIFY_SELF: 'CANNOT_MODIFY_SELF',
  PAYLOAD_TOO_LARGE: 'PAYLOAD_TOO_LARGE',
  INVALID_IMAGE: 'INVALID_IMAGE',
  TOO_MANY_REQUESTS: 'TOO_MANY_REQUESTS',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
};

export const ERROR_MESSAGES = {
  VALIDATION_ERROR: 'Проверьте правильность заполнения полей',
  INVALID_TOKEN: 'Ссылка недействительна или устарела',
  INVALID_RESET_TOKEN: 'Ссылка для сброса пароля устарела или уже использована',
  UNAUTHORIZED: 'Требуется вход в систему',
  INVALID_CREDENTIALS: 'Неверный email или пароль',
  REFRESH_RACE: 'Сессия обновляется, повторите запрос',
  FORBIDDEN: 'Недостаточно прав',
  USER_BLOCKED: 'Учётная запись заблокирована',
  EMAIL_NOT_VERIFIED: 'Подтвердите адрес электронной почты',
  CSRF_REJECTED: 'Запрос отклонён: недопустимый источник',
  NOT_FOUND: 'Не найдено',
  EMAIL_TAKEN: 'Этот email уже зарегистрирован',
  ALREADY_SAVED: 'Выставка уже в вашем списке',
  ALREADY_SUBSCRIBED: 'Такая подписка уже есть',
  SUBSCRIPTION_LIMIT: `Можно иметь не больше ${MAX_SUBSCRIPTIONS} подписок`,
  TOO_MANY_PENDING: `На рассмотрении может быть не больше ${MAX_PENDING_SUBMISSIONS} заявок`,
  ALREADY_PROCESSED: 'Заявка уже рассмотрена',
  ALREADY_VERIFIED: 'Адрес уже подтверждён',
  CANNOT_MODIFY_SELF: 'Нельзя изменить или удалить свою учётную запись',
  PAYLOAD_TOO_LARGE: 'Слишком большой запрос',
  INVALID_IMAGE: `Загрузите изображение JPEG, PNG или WebP размером до ${IMAGE_UPLOAD.maxSizeLabel}`,
  TOO_MANY_REQUESTS: 'Слишком много попыток, повторите позже',
  INTERNAL_ERROR: 'Внутренняя ошибка сервера',
  SERVICE_UNAVAILABLE: 'Сервис временно недоступен, повторите позже',
};

export const BRAND_COLORS = {
  ultramarine: [
    '#ecedfd',
    '#d4d7fa',
    '#a7adf4',
    '#7983ee',
    '#5562e8',
    '#3d4be5',
    '#2c3be2',
    '#1f2fe0',
    '#1a27bd',
    '#141f97',
  ],
  ultramarineShade: 7,
  graphite: '#141414',
  paper: '#ffffff',
  panel: '#f4f4f2',
  line: '#e2e2de',
  muted: '#62625e',
  accentSoft: 'rgba(31, 47, 224, 0.14)',
  success: '#11795a',
  successSoft: 'rgba(17, 121, 90, 0.16)',
  warning: '#a34b00',
  warningSoft: 'rgba(163, 75, 0, 0.12)',
  danger: '#b3261e',
  dangerSoft: 'rgba(179, 38, 30, 0.1)',
  scrim: 'rgba(0, 0, 0, 0.45)',
  mapCountryLine: '#8a8f9c',
  mapCountryFill: 'rgba(20, 20, 20, 0.03)',
  mapCityFill: 'rgba(31, 47, 224, 0.06)',
  pinShadow: 'rgba(0, 0, 0, 0.35)',
};

const ACCENT = BRAND_COLORS.ultramarine[BRAND_COLORS.ultramarineShade];

export const BRAND_FONT = '"Inter Variable", Inter, sans-serif';
export const YMAPS_SCRIPT_URL = 'https://api-maps.yandex.ru/v3/';
export const YMAPS_LANG = 'ru_RU';

export const DATE_FORMAT = 'D MMMM YYYY';

export const MAP_STYLES = {
  countryBoundary: {
    stroke: BRAND_COLORS.mapCountryLine,
    strokeWidth: 1,
    fill: BRAND_COLORS.mapCountryFill,
  },
  cityBoundary: {
    stroke: ACCENT,
    strokeWidth: 2,
    fill: BRAND_COLORS.mapCityFill,
  },
  marker: {
    color: ACCENT,
    activeColor: BRAND_COLORS.warning,
    borderColor: BRAND_COLORS.paper,
    borderWidth: 3,
    width: 30,
    shadowColor: BRAND_COLORS.pinShadow,
    activeZIndex: 1,
  },
  popup: { width: 260, offset: 12, zoomColumn: 36 },
  cityZoom: 11,
  pointZoom: 14,
  height: {
    catalog: 520,
    catalogWide: 'calc(100dvh - 250px)',
    mini: 260,
    picker: 320,
  },
  coordinateDecimals: 6,
};

export const CATALOG_PERIODS = {
  today: 0,
  week: 7,
  month: 30,
};

export const CATALOG_SORTS = [
  {
    sort: EXHIBITION_SORT.START_DATE,
    order: SORT_ORDER.ASC,
    label: 'Сначала ближайшие',
  },
  {
    sort: EXHIBITION_SORT.START_DATE,
    order: SORT_ORDER.DESC,
    label: 'Сначала поздние',
  },
  { sort: EXHIBITION_SORT.TITLE, order: SORT_ORDER.ASC, label: 'По названию' },
  {
    sort: EXHIBITION_SORT.SAVED_COUNT,
    order: SORT_ORDER.DESC,
    label: 'Сначала популярные',
  },
];

export const COVER_PALETTES = [
  { background: '#3a3226', square: '#2f5f9e', circle: '#e3c95a' },
  { background: '#1f3d33', square: '#b23a6b', circle: '#5fb7c9' },
  { background: '#22324a', square: '#8a5a2b', circle: '#7b5ce0' },
  { background: '#4a1d36', square: '#2f8a5e', circle: '#e0735e' },
  { background: '#2b2f45', square: '#d1a84a', circle: '#4f8fd6' },
  { background: '#3a2a20', square: '#4f7a5a', circle: '#e3a04f' },
  { background: '#33301f', square: '#3f6fb0', circle: '#e6c14f' },
];

export const PLURALS = {
  exhibitions: ['выставка', 'выставки', 'выставок'],
};

export const UI_TEXTS = {
  appName: 'Exhibitions',
  appTagline: 'Каталог выставок Беларуси',
  titleSeparator: ' - ',
  dot: ' · ',
  loading: 'Загрузка...',
  close: 'Закрыть',
  cancel: 'Отмена',
  save: 'Сохранить',
  delete: 'Удалить',
  retry: 'Повторить',
  more: 'Подробнее',
  pagination: 'Страницы',
  loadError: 'Не удалось загрузить данные',
  finished: 'Завершена',
  priceFree: 'Бесплатно',
  priceUnknown: 'Не указана',
  sessionExpired: 'Сессия истекла, войдите снова',
  addToList: 'Сохранить',
  removeFromList: 'Убрать из сохранённых',
  newNotificationTitle: 'Новая выставка по вашей подписке',
  exhibitionStatus: {
    ongoing: 'Идёт',
    upcoming: 'Скоро',
    finished: 'Завершена',
  },
  submissionStatus: {
    pending: 'На рассмотрении',
    approved: 'Опубликована',
    rejected: 'Отклонена',
  },
  // Карта
  mapUnavailable: 'Карта недоступна',
  mapUnavailableText: 'Не удалось загрузить Яндекс Карты. Список выставок работает как обычно.',
  mapTruncated: `Показаны первые ${MAP_MARKERS_MAX} выставок`,
  osmAttribution: ' ',
  clearPoint: 'Убрать точку',
  pickPointHint: 'Нажмите на карту, чтобы отметить место выставки',
  closeCard: 'Закрыть карточку',
  zoomIn: '+',
  zoomOut: '-',
  zoomInLabel: 'Приблизить карту',
  zoomOutLabel: 'Отдалить карту',
  networkError: 'Нет связи с сервером. Проверьте подключение и повторите',
  tooManyRequests: (minutes) => `Слишком много попыток. Повторите через ${minutes} мин.`,
  resendVerification: 'Отправить письмо повторно',
  verificationSent: 'Письмо отправлено. Проверьте почту',
  errorTitle: 'Ошибка',
  crashTitle: 'Что-то пошло не так',
  crashText: 'Произошла непредвиденная ошибка. Обновите страницу - обычно это помогает.',
  reload: 'Обновить',
  notFoundTitle: '404. Не найдено',
  notFoundText: 'Такой страницы нет. Возможно, выставку удалили или в адресе опечатка.',
  forbiddenTitle: '403. Нет доступа',
  forbiddenText: 'Эта страница доступна только администратору.',
  toCatalog: 'Перейти в каталог',
  showPassword: 'Показать',
  hidePassword: 'Скрыть',
  nav: {
    main: 'Основная навигация',
    catalog: 'Каталог',
    account: 'Личный кабинет',
    accountShort: 'Кабинет',
    admin: 'Админ-панель',
    adminShort: 'Админ',
    login: 'Войти',
    register: 'Регистрация',
    logout: 'Выйти',
    profile: 'Профиль',
    userMenu: 'Меню пользователя',
    unread: (count) => `непрочитанных уведомлений: ${count}`,
  },
  catalog: {
    searchLabel: 'Поиск выставок',
    searchPlaceholder: 'Название выставки или площадка',
    find: 'Найти',
    cityLabel: 'Город',
    allCities: 'Все города',
    categoryLabel: 'Категория',
    allCategories: 'Все категории',
    periodLabel: 'Период',
    periods: {
      any: 'Любые даты',
      today: 'Сегодня',
      week: 'Ближайшие 7 дней',
      month: 'Ближайшие 30 дней',
      custom: 'Выбрать даты',
    },
    dateFrom: 'С даты',
    dateTo: 'По дату',
    includePast: 'Завершённые',
    sortLabel: 'Сортировка',
    reset: 'Сбросить',
    onMap: (count) => `на карте ${count}`,
    viewLabel: 'Вид каталога',
    viewList: 'Список',
    viewMap: 'Карта',
    empty: 'Выставки не найдены',
    emptyText: 'Попробуйте изменить запрос или сбросить фильтры.',
  },
  exhibition: {
    back: 'Назад к каталогу',
    dates: 'Даты',
    city: 'Город',
    address: 'Площадка и адрес',
    addressOnMap: 'Отмечено на карте',
    price: 'Билет',
    category: 'Категория',
    showOnMap: 'Показать на карте',
    subscribe: (category) => `Подписаться на «${category}»`,
    unsubscribe: (category) => `Отписаться от «${category}»`,
    subscribed: (category) => `Вы подписались на «${category}»`,
    unsubscribed: (category) => `Подписка на «${category}» отменена`,
    backToExhibition: 'Назад к выставке',
    mapTitle: (title) => `${title} на карте`,
  },
  auth: {
    email: 'Email',
    password: 'Пароль',
    name: 'Имя',
    newPassword: 'Новый пароль',
    confirmPassword: 'Повторите пароль',
    passwordHint: `Не короче ${FIELD_RULES.password.min} символов`,
    loginTitle: 'Вход',
    loginText: 'Войдите, чтобы сохранять выставки, подавать заявки и получать уведомления.',
    loginSubmit: 'Войти',
    forgot: 'Забыли пароль?',
    noAccount: 'Нет учётной записи?',
    toRegister: 'Зарегистрироваться',
    registerTitle: 'Регистрация',
    registerText: 'После регистрации мы отправим письмо для подтверждения адреса.',
    registerSubmit: 'Зарегистрироваться',
    hasAccount: 'Уже есть учётная запись?',
    toLogin: 'Войти',
    registeredTitle: 'Проверьте почту',
    registeredText: (email) =>
      `Мы отправили письмо со ссылкой для подтверждения на ${email}. Подтвердите адрес, чтобы подавать заявки на выставки. Остальные возможности уже доступны.`,
    forgotTitle: 'Восстановление пароля',
    forgotText: 'Укажите email - мы отправим на него ссылку для сброса пароля.',
    forgotSubmit: 'Отправить ссылку',
    forgotDone: 'Если адрес зарегистрирован, мы отправили на него ссылку для сброса пароля.',
    backToLogin: 'Вернуться ко входу',
    resetTitle: 'Новый пароль',
    resetText: 'Придумайте новый пароль. После сохранения все сеансы будут завершены.',
    resetSubmit: 'Сохранить пароль',
    resetDone: 'Пароль изменён. Войдите с новым паролем.',
    linkInvalidTitle: 'Ссылка недействительна',
    resetInvalidText: 'Ссылка для сброса пароля устарела или уже использована.',
    requestNewLink: 'Запросить новую ссылку',
    verifyChecking: 'Проверяем ссылку...',
    verifiedTitle: 'Адрес подтверждён',
    verifiedText: 'Теперь вы можете подавать заявки на выставки.',
    verifyInvalidText: 'Ссылка устарела или уже использована. Отправьте письмо повторно.',
    loginToResend: 'Войдите, чтобы отправить письмо повторно.',
  },
  account: {
    title: 'Личный кабинет',
    tabsLabel: 'Разделы личного кабинета',
    tabs: {
      saved: 'Сохранённые',
      submissions: 'Мои заявки',
      subscriptions: 'Подписки',
      notifications: 'Уведомления',
      profile: 'Профиль',
    },
    savedEmpty: 'Здесь пока пусто',
    savedEmptyText: 'Сохраняйте выставки из каталога, чтобы не потерять их.',
    submissionFormTitle: 'Новая заявка на выставку',
    submissionFormText: `Заявку проверит администратор. На рассмотрении может быть не больше ${MAX_PENDING_SUBMISSIONS} заявок.`,
    submissionSent: 'Заявка отправлена на модерацию',
    submit: 'Отправить на модерацию',
    sentTitle: 'Отправленные заявки',
    sentEmpty: 'Вы ещё не отправляли заявок.',
    sentAt: (date) => `отправлена ${date}`,
    rejectReason: (reason) => `Причина: ${reason}`,
    openExhibition: 'Открыть выставку',
    verifyTitle: 'Подтвердите адрес электронной почты',
    verifyText:
      'Подавать заявки можно после подтверждения адреса. Ссылка - в письме после регистрации.',
    subscriptionsText:
      'Мы сообщим о новых выставках по выбранным категориям и городам. Пустое поле означает «любые».',
    subscriptionsCount: (count) => `${count} из ${MAX_SUBSCRIPTIONS}`,
    anyCategory: 'Любая категория',
    anyCity: 'Любой город',
    subscribe: 'Подписаться',
    unsubscribe: 'Отписаться',
    subscriptionsEmpty: 'Подписок пока нет.',
    subscriptionCreated: 'Подписка оформлена',
    subscriptionDeleted: 'Подписка удалена',
    notificationsEmpty: 'Уведомлений пока нет.',
    unreadOnly: 'Только непрочитанные',
    markAllRead: 'Прочитать все',
    markRead: 'Прочитано',
    newBadge: 'Новое',
    nameTitle: 'Имя',
    saveName: 'Сохранить имя',
    nameSaved: 'Имя изменено',
    passwordTitle: 'Смена пароля',
    currentPassword: 'Текущий пароль',
    changePassword: 'Изменить пароль',
    passwordChanged: 'Пароль изменён. Остальные сеансы завершены',
    emailTitle: 'Электронная почта',
    emailVerified: 'Адрес подтверждён',
    emailNotVerifiedBadge: 'Не подтверждён',
    emailNotVerified: 'Адрес не подтверждён: без подтверждения нельзя подать заявку.',
  },
  exhibitionForm: {
    title: 'Название',
    description: 'Описание',
    descriptionHint: `Необязательно. Если заполняете - от ${FIELD_RULES.description.min} символов: о чём выставка, что можно увидеть`,
    city: 'Город',
    category: 'Категория',
    choose: 'Выберите',
    address: 'Площадка и адрес',
    addressPlaceholder: 'Например: Национальный художественный музей, ул. Ленина, 20',
    addressHint: 'Можно не заполнять, если отмечено место на карте',
    startDate: 'Начало',
    endDate: 'Окончание',
    price: `Стоимость билета, ${COUNTRY.currency}`,
    priceHint: 'Оставьте пустым, если неизвестна; 0 - бесплатно',
    point: 'Место на карте',
    pointHint: 'Можно не отмечать, если указаны площадка и адрес',
    cover: 'Фото обложки',
    dropzone: 'Перетащите файл или выберите',
    dropzoneHint: `JPEG, PNG или WebP до ${IMAGE_UPLOAD.maxSizeLabel}`,
    uploading: 'Загрузка фото...',
    removeCover: 'Убрать фото',
    coverAlt: 'Обложка выставки',
  },
  admin: {
    title: 'Панель администратора',
    subtitle: 'Модерация заявок, каталог и учётные записи',
    tabsLabel: 'Разделы администрирования',
    addExhibition: 'Добавить выставку',
    stats: {
      pending: 'Ждут проверки',
      total: 'Опубликовано',
      active: 'Идут и скоро',
      users: 'Пользователей',
    },
    tabs: {
      submissions: 'Заявки',
      exhibitions: 'Выставки',
      users: 'Пользователи',
    },
    statusFilterLabel: 'Статус заявок',
    statusAll: 'Все',
    columns: {
      submission: 'Заявка',
      author: 'Автор',
      dates: 'Даты',
      status: 'Статус',
      actions: 'Действия',
      exhibition: 'Выставка',
      saved: 'Сохранений',
      user: 'Пользователь',
      role: 'Роль',
      registered: 'Зарегистрирован',
      category: 'Категория',
      exhibitions: 'Выставок',
    },
    approve: 'Одобрить и опубликовать',
    reject: 'Отклонить',
    rejectTitle: (title) => `Отклонить «${title}»`,
    rejectHint: 'Причину увидит автор заявки в личном кабинете.',
    rejectReason: 'Причина',
    rejectSubmit: 'Отклонить заявку',
    approved: 'Заявка одобрена, выставка опубликована',
    rejected: 'Заявка отклонена',
    submissionsEmpty: 'Заявок нет',
    topSaved: 'Чаще всего сохраняют',
    byCategory: 'Категории',
    backToAdmin: 'Назад к заявкам',
    backToExhibitions: 'Назад к выставкам',
    submittedAt: 'Отправлена',
    reviewedAt: 'Рассмотрена',
    searchExhibitions: 'Поиск по названию',
    searchUsers: 'Поиск по имени или email',
    edit: 'Изменить',
    exhibitionsEmpty: 'Выставок не найдено',
    deleteExhibitionTitle: 'Удалить выставку?',
    deleteExhibitionText: (title) =>
      `Выставка «${title}» будет снята с публикации и удалена. Действие нельзя отменить.`,
    exhibitionDeleted: 'Выставка удалена',
    exhibitionCreated: 'Выставка опубликована',
    exhibitionUpdated: 'Изменения сохранены',
    publish: 'Опубликовать',
    saveChanges: 'Сохранить изменения',
    roles: { user: 'Пользователь', admin: 'Администратор' },
    roleLabel: (name) => `Роль пользователя ${name}`,
    blocked: 'Заблокирован',
    active: 'Активен',
    block: 'Заблокировать',
    unblock: 'Разблокировать',
    you: 'Это вы',
    notVerified: 'email не подтверждён',
    usersEmpty: 'Пользователи не найдены',
    userUpdated: 'Изменения сохранены',
    deleteUserTitle: 'Удалить пользователя?',
    deleteUserText: (name) =>
      `Учётная запись «${name}», её заявки, подписки и личный список будут удалены. Действие нельзя отменить.`,
    userDeleted: 'Пользователь удалён',
  },
  pages: {
    catalog: { title: 'Каталог выставок' },
    verifyEmail: { title: 'Подтверждение адреса' },
    adminExhibitionNew: { title: 'Новая выставка' },
    adminExhibitionEdit: { title: 'Изменение выставки' },
  },
};
