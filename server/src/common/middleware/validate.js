// Проверка входных данных запроса схемами zod.
// Цепочка маршрута: ... - validate({ body: registerSchema }) - контроллер.
import { ZodError } from 'zod';

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Тело: пустая строка в поле - null. Формы отправляют '' для незаполненного поля,
 * а для API незаполненное необязательное поле - это null («не указано»).
 * Если поле обязательное, схема сообщит «Обязательное поле».
 */
function emptyStringsToNull(body) {
  if (!isPlainObject(body)) return body;
  return Object.fromEntries(
    Object.entries(body).map(([key, value]) => [key, value === '' ? null : value]),
  );
}

/**
 * Query: пустой параметр (?cityId=) отбрасывается - тогда срабатывает значение по умолчанию
 * из схемы (например, page = 1), как будто параметра нет вовсе.
 */
function withoutEmptyParams(query) {
  return Object.fromEntries(Object.entries(query).filter(([, value]) => value !== ''));
}

/**
 * Проверяет body, query и params. Неизвестные поля отбрасываются (так работает z.object).
 * Результат кладётся в req.valid: в Express 5 свойство req.query доступно только для чтения,
 * поэтому проверенные значения не записываются обратно в req.
 * Ошибка проверки (ZodError) уходит в errorHandler и становится ответом 400 VALIDATION_ERROR.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    // safeParse не бросает исключение, поэтому проверяются все три части,
    // и клиент сразу получает ошибки всех полей, а не только первой части.
    const body = schemas.body?.safeParse(emptyStringsToNull(req.body));
    const query = schemas.query?.safeParse(withoutEmptyParams(req.query));
    const params = schemas.params?.safeParse(req.params);

    const issues = [body, query, params].flatMap((result) => result?.error?.issues ?? []);
    if (issues.length > 0) throw new ZodError(issues);

    req.valid = { body: body?.data, query: query?.data, params: params?.data };
    next();
  };
}
