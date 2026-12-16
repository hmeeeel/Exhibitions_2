import { PAGE_ROUTES, ROLES, UI_TEXTS } from '@app/shared';

export function canSee(item, user) {
  if (item.access === 'all') return true;
  if (item.access === 'guest') return !user;
  if (item.access === 'user') return Boolean(user);
  return user?.role === ROLES.ADMIN;
}

export function isActive(item, pathname) {
  if (!item.section) return pathname === item.to;
  return pathname === item.section || pathname.startsWith(`${item.section}/`);
}

const { nav } = UI_TEXTS;

export const NAV_ITEMS = [
  {
    to: PAGE_ROUTES.HOME,
    label: nav.catalog,
    shortLabel: nav.catalog,
    access: 'all',
    section: '',
  },
  {
    to: PAGE_ROUTES.SAVED,
    label: nav.account,
    shortLabel: nav.accountShort,
    access: 'user',
    section: '/me',
    withUnread: true,
  },
  {
    to: PAGE_ROUTES.ADMIN,
    label: nav.admin,
    shortLabel: nav.adminShort,
    access: 'admin',
    section: PAGE_ROUTES.ADMIN,
  },
  {
    to: PAGE_ROUTES.LOGIN,
    label: nav.login,
    shortLabel: nav.login,
    access: 'guest',
    section: '',
  },
];

export const HEADER_ITEMS = NAV_ITEMS.filter((item) => item.access !== 'guest');
