// Форматирование значений для показа пользователю.
import { COUNTRY, DATE_FORMAT, UI_TEXTS } from '@app/shared';
import dayjs from 'dayjs';

// Один форматтер на всё приложение: создавать Intl.NumberFormat при каждом вызове дорого.
const priceFormatter = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: COUNTRY.currency,
});

// Короткая дата без года - для карточек: «12 мая».
const SHORT_DATE_FORMAT = 'D MMMM';
// Дата и время момента (createdAt и т. п.): «12 мая 2026, 14:05».
const DATE_TIME_FORMAT = 'D MMMM YYYY, HH:mm';

/** «Минск · ул. Ленина, 20»; если адрес не указан (есть только точка на карте) - просто город. */
export function formatPlace(cityName, address) {
  return address ? `${cityName}${UI_TEXTS.dot}${address}` : cityName;
}

/** Стоимость: 0 - «Бесплатно», null - «Не указана», иначе «12,50 BYN». */
export function formatPrice(price) {
  if (price === null) return UI_TEXTS.priceUnknown;
  if (price === 0) return UI_TEXTS.priceFree;
  return priceFormatter.format(price);
}

/** Календарная дата 'YYYY-MM-DD' - «12 мая 2026» (локаль ru подключена в Providers). */
export function formatDate(date) {
  return dayjs(date).locale('ru').format(DATE_FORMAT);
}

/** Период выставки полностью: «12 мая 2026 - 30 июня 2026» или одна дата, если выставка однодневная. */
export function formatDateRange(startDate, endDate) {
  if (startDate === endDate) return formatDate(startDate);
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

/** Дата для карточки: год не пишется, если он текущий («12 мая»), иначе «12 мая 2027». */
function formatShortDate(date) {
  const value = dayjs(date).locale('ru');
  return value.year() === dayjs().year() ? value.format(SHORT_DATE_FORMAT) : formatDate(date);
}

/** Период для карточки: «15 сентября - 12 февраля 2027». */
export function formatDateRangeShort(startDate, endDate) {
  if (startDate === endDate) return formatShortDate(startDate);
  return `${formatShortDate(startDate)} - ${formatShortDate(endDate)}`;
}

/** Момент времени (строка ISO от сервера) - «12 мая 2026, 14:05» в часовом поясе браузера. */
export function formatDateTime(isoString) {
  return dayjs(isoString).locale('ru').format(DATE_TIME_FORMAT);
}

/** Момент времени - только дата: «12 мая 2026». */
export function formatMomentDate(isoString) {
  return dayjs(isoString).locale('ru').format(DATE_FORMAT);
}

/**
 * Слово в нужной форме после числа: pluralize(5, ['выставка', 'выставки', 'выставок']) - 'выставок'.
 * Правило русского языка: 1, 21, 31... - первая форма; 2–4, 22–24... - вторая; остальное (и 11–14) - третья.
 */
export function pluralize(count, forms) {
  const lastTwo = Math.abs(count) % 100;
  const last = lastTwo % 10;
  if (lastTwo >= 11 && lastTwo <= 14) return forms[2];
  if (last === 1) return forms[0];
  if (last >= 2 && last <= 4) return forms[1];
  return forms[2];
}

/** Инициалы для кружка меню пользователя: «Анна Смирнова» - «АС», «Мария» - «МА». */
export function initials(name) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0] ?? '';
  const second = words[1] ?? '';
  const letters = second ? first.charAt(0) + second.charAt(0) : first.slice(0, 2);
  return letters.toUpperCase();
}
