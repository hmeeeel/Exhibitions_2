import { PAGE_DEFAULT } from '@app/shared';
import { useSearchParams } from 'react-router';

// Номер страницы в адресе: только положительное целое, иначе - первая страница.
const PAGE_PATTERN = /^[1-9]\d*$/;

export function useSearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get('q') ?? '';
  const rawPage = searchParams.get('page') ?? '';
  const page = PAGE_PATTERN.test(rawPage) ? Number(rawPage) : PAGE_DEFAULT;

  /** Новый поиск всегда начинается с первой страницы. */
  function setSearch(nextQ) {
    setSearchParams(nextQ ? { q: nextQ } : {});
  }

  function setPage(nextPage) {
    setSearchParams({ ...(q ? { q } : {}), page: String(nextPage) });
  }

  return { q, page, setSearch, setPage };
}
