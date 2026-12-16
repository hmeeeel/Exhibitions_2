import { BRAND_COLORS, buildPath, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Group, Pagination, Stack, Table, Text } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router';
import { deleteExhibition, fetchAdminExhibitions } from '../api/admin';
import { queryKeys } from '../api/queryKeys';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { SearchForm } from '../components/SearchForm';
import { StatusBadges } from '../components/StatusBadges';
import { useSearchPage } from '../features/admin/useSearchPage';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { formatDateRangeShort, formatPlace } from '../utils/format';

const { admin: texts } = UI_TEXTS;

const SEARCH_WIDTH = 520;
const TABLE_MIN_WIDTH = 760;

export function AdminExhibitionsPage() {
  const queryClient = useQueryClient();
  const { q, page, setSearch, setPage } = useSearchPage();
  const params = { q: q || undefined, page };
  const query = useQuery({
    queryKey: queryKeys.admin.exhibitions(params),
    queryFn: () => fetchAdminExhibitions(params),
    placeholderData: keepPreviousData,
  });

  const remove = useMutation({
    mutationFn: deleteExhibition,
    onSuccess: () => {
      notifications.show({
        color: 'ultramarine',
        message: texts.exhibitionDeleted,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.exhibitions.all,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.citiesAll });
    },
  });

  function confirmDelete(exhibition) {
    modals.openConfirmModal({
      title: texts.deleteExhibitionTitle,
      children: <Text size="sm">{texts.deleteExhibitionText(exhibition.title)}</Text>,
      labels: { confirm: UI_TEXTS.delete, cancel: UI_TEXTS.cancel },
      confirmProps: { color: BRAND_COLORS.danger },
      onConfirm: () => remove.mutate(exhibition.id),
    });
  }

  function renderTable() {
    if (query.isPending) return <LoadingState />;
    if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;
    const { items, total, limit } = query.data;
    if (items.length === 0) return <EmptyState title={texts.exhibitionsEmpty} />;
    const pageCount = Math.ceil(total / limit);

    return (
      <>
        <Table.ScrollContainer minWidth={TABLE_MIN_WIDTH}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{texts.columns.exhibition}</Table.Th>
                <Table.Th>{texts.columns.dates}</Table.Th>
                <Table.Th>{texts.columns.status}</Table.Th>
                <Table.Th ta="right">{texts.columns.saved}</Table.Th>
                <Table.Th>{texts.columns.actions}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {items.map((exhibition) => (
                <Table.Tr key={exhibition.id}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={buildPath(PAGE_ROUTES.EXHIBITION, {
                        id: exhibition.id,
                      })}
                      fw={700}
                      c="dark"
                    >
                      {exhibition.title}
                    </Anchor>
                    <Text size="sm" lineClamp={1}>
                      {formatPlace(exhibition.cityName, exhibition.address)}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">
                      {formatDateRangeShort(exhibition.startDate, exhibition.endDate)}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <StatusBadges
                      startDate={exhibition.startDate}
                      endDate={exhibition.endDate}
                      categoryName={exhibition.categoryName}
                    />
                  </Table.Td>
                  <Table.Td ta="right">{exhibition.savedCount}</Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Button
                        size="xs"
                        variant="default"
                        component={Link}
                        to={buildPath(PAGE_ROUTES.ADMIN_EXHIBITION_EDIT, {
                          id: exhibition.id,
                        })}
                      >
                        {texts.edit}
                      </Button>
                      <Button
                        size="xs"
                        variant="default"
                        c="var(--app-danger)"
                        loading={remove.isPending && remove.variables === exhibition.id}
                        onClick={() => confirmDelete(exhibition)}
                      >
                        {UI_TEXTS.delete}
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        {pageCount > 1 && (
          <Pagination
            total={pageCount}
            value={page}
            onChange={setPage}
            aria-label={UI_TEXTS.pagination}
          />
        )}
      </>
    );
  }

  return (
    <Stack gap="md">
      <SearchForm
        value={q}
        placeholder={texts.searchExhibitions}
        label={texts.searchExhibitions}
        onSearch={setSearch}
        maw={SEARCH_WIDTH}
      />
      {renderTable()}
    </Stack>
  );
}
