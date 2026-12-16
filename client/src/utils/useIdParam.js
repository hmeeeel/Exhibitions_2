import { useParams } from 'react-router';

// Только цифры, без ведущего нуля: «12» - да, «012», «1e3», «-5», «abc» - нет.
const ID_PATTERN = /^[1-9]\d*$/;

/** Числовой :id из адреса страницы; null - параметр нечисловой (тогда показывается «Не найдено»). */
export function useIdParam() {
  const { id } = useParams();
  if (!id || !ID_PATTERN.test(id)) return null;
  return Number(id);
}
