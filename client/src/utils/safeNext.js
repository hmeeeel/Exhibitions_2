import { PAGE_ROUTES } from '@app/shared';

/**
 * Безопасный адрес возврата после входа (параметр ?next=...).
 * Принимается только путь внутри сайта: начинается с одного «/». Адреса вида «//evil.example»
 * и «https://...» отбрасываются - иначе ссылка «войти» могла бы увести пользователя на чужой сайт.
 * Обратная косая черта тоже запрещена: браузеры читают «/\evil.example» как «//evil.example».
 */
export function safeNext(next) {
  if (!next?.startsWith('/') || next.startsWith('//') || next.includes('\\')) {
    return PAGE_ROUTES.HOME;
  }
  return next;
}

/** Адрес страницы входа с возвратом на текущую страницу: /login?next=%2Fme%2Fsaved */
export function buildLoginPath(next) {
  return `${PAGE_ROUTES.LOGIN}?${new URLSearchParams({ next })}`;
}
