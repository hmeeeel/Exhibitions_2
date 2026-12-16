import { COUNTRY } from '../constants.js';

//  en-CA для YYYY-MM-DD
const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: COUNTRY.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function today(now = new Date()) {
  return isoDateFormatter.format(now);
}

/** Выставка завершена, если дата окончания раньше сегодняшней. Строки 'YYYY-MM-DD' сравниваются как даты. */
export function isExhibitionFinished(endDate, now = new Date()) {
  return endDate < today(now);
}

export function getExhibitionStatus(startDate, endDate, now = new Date()) {
  const todayDate = today(now);
  if (endDate < todayDate) return 'finished';
  if (startDate > todayDate) return 'upcoming';
  return 'ongoing';
}

export function addDays(date, days) {
  const result = new Date(`${date}T00:00:00Z`);
  result.setUTCDate(result.getUTCDate() + days);
  return result.toISOString().slice(0, 10);
}
