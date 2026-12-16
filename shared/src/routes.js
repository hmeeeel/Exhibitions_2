export const PAGE_ROUTES = {
  HOME: '/',
  EXHIBITION: '/exhibitions/:id',
  EXHIBITION_MAP: '/exhibitions/:id/map',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',
  VERIFY_EMAIL: '/verify-email',
  SAVED: '/me/saved',
  SUBMISSION_NEW: '/me/submissions/new',
  PROFILE: '/me/profile',
  SUBSCRIPTIONS: '/me/subscriptions',
  NOTIFICATIONS: '/me/notifications',
  ADMIN: '/admin',
  ADMIN_SUBMISSION: '/admin/submissions/:id',
  ADMIN_EXHIBITIONS: '/admin/exhibitions',
  ADMIN_EXHIBITION_NEW: '/admin/exhibitions/new',
  ADMIN_EXHIBITION_EDIT: '/admin/exhibitions/:id/edit',
  ADMIN_USERS: '/admin/users',
  NOT_FOUND: '*',
};

const API = '/api';
const AUTH = `${API}/auth`;
const ME = `${API}/me`;
const ADMIN = `${API}/admin`;

export const API_ROUTES = {
  HEALTH: `${API}/health`,

  AUTH: {
    BASE: AUTH,
    REGISTER: `${AUTH}/register`,
    LOGIN: `${AUTH}/login`,
    REFRESH: `${AUTH}/refresh`,
    LOGOUT: `${AUTH}/logout`,
    ME: `${AUTH}/me`,
    VERIFY_EMAIL: `${AUTH}/verify-email`,
    RESEND_VERIFICATION: `${AUTH}/resend-verification`,
    FORGOT_PASSWORD: `${AUTH}/forgot-password`,
    RESET_PASSWORD: `${AUTH}/reset-password`,
  },

  ME: {
    PROFILE: ME,
    SAVED: `${ME}/saved`,
    SAVED_ITEM: `${ME}/saved/:exhibitionId`,
    SUBMISSIONS: `${ME}/submissions`,
    SUBSCRIPTIONS: `${ME}/subscriptions`,
    SUBSCRIPTION: `${ME}/subscriptions/:id`,
    NOTIFICATIONS: `${ME}/notifications`,
    NOTIFICATION_READ: `${ME}/notifications/:id/read`,
    NOTIFICATIONS_READ_ALL: `${ME}/notifications/read-all`,
  },

  CATALOG: {
    EXHIBITIONS: `${API}/exhibitions`,
    EXHIBITIONS_MAP: `${API}/exhibitions/map`,
    EXHIBITION: `${API}/exhibitions/:id`,
    CATEGORIES: `${API}/categories`,
    CITIES: `${API}/cities`,
    CITY: `${API}/cities/:id`,
  },

  SUBMISSIONS: {
    CREATE: `${API}/submissions`,
  },

  UPLOADS: {
    IMAGES: `${API}/uploads/images`,
    FILES: `${API}/uploads/files`,
  },

  ADMIN: {
    STATS: `${ADMIN}/stats`,
    SUBMISSIONS: `${ADMIN}/submissions`,
    SUBMISSION: `${ADMIN}/submissions/:id`,
    SUBMISSION_APPROVE: `${ADMIN}/submissions/:id/approve`,
    SUBMISSION_REJECT: `${ADMIN}/submissions/:id/reject`,
    EXHIBITIONS: `${ADMIN}/exhibitions`,
    EXHIBITION: `${ADMIN}/exhibitions/:id`,
    USERS: `${ADMIN}/users`,
    USER: `${ADMIN}/users/:id`,
  },
};

export const WS_ROUTE = '/ws';

export function buildPath(route, params) {
  return route.replace(/:(\w+)/g, (_placeholder, name) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Не передан параметр «${name}» для пути ${route}`);
    return encodeURIComponent(String(value));
  });
}
