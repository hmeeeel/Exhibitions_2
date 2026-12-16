export function escapeLike(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

/** Шаблон «содержит подстроку» для ILIKE: '%текст%'. */
export function containsPattern(text) {
  return `%${escapeLike(text)}%`;
}
