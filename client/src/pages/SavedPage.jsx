import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Button, Pagination, SimpleGrid, Stack } from '@mantine/core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { queryKeys } from '../api/queryKeys';
import { fetchSaved } from '../api/saved';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { ExhibitionListCard } from '../features/catalog/ExhibitionListCard';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { useToggleSaved } from '../features/exhibition/useToggleSaved';

const { account: texts } = UI_TEXTS;

export function SavedPage() {
  const [page, setPage] = useState(1);
  const params = { page };
  const query = useQuery({
    queryKey: queryKeys.exhibitions.saved(params),
    queryFn: () => fetchSaved(params),
    placeholderData: keepPreviousData,
  });
  const toggle = useToggleSaved();

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const { items, total, limit } = query.data;
  if (total === 0) {
    return (
      <EmptyState
        title={texts.savedEmpty}
        text={texts.savedEmptyText}
        action={
          <Button component={Link} to={PAGE_ROUTES.HOME}>
            {UI_TEXTS.toCatalog}
          </Button>
        }
      />
    );
  }

  const pageCount = Math.ceil(total / limit);
  return (
    <Stack gap="md">
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="sm">
        {items.map((exhibition) => (
          <ExhibitionListCard
            key={exhibition.id}
            exhibition={exhibition}
            action={
              <Button
                variant="default"
                size="xs"
                onClick={() => toggle.mutate({ exhibitionId: exhibition.id, save: false })}
              >
                {UI_TEXTS.removeFromList}
              </Button>
            }
          />
        ))}
      </SimpleGrid>
      {pageCount > 1 && (
        <Pagination
          total={pageCount}
          value={page}
          onChange={setPage}
          aria-label={UI_TEXTS.pagination}
        />
      )}
    </Stack>
  );
}
