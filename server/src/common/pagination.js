// Пагинация списков: страница page (с 1) и размер страницы limit.

/** Сколько строк пропустить, чтобы получить страницу page: page = 1 - 0, page = 2 - limit, ... */
export function toOffset(page, limit) {
  return (page - 1) * limit;
}

// Ответ со страницей списка: { items, total, page, limit }
export function makePage(items, total, page, limit) {
  return { items, total, page, limit };
}
