import {
  adminSubmissionsQuerySchema,
  buildPath,
  PAGE_ROUTES,
  SUBMISSION_FILTER_ALL,
  SUBMISSION_STATUS,
  UI_TEXTS,
} from '@app/shared';
import {
  Anchor,
  Button,
  Group,
  Pagination,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { fetchAdminSubmissions, fetchStats } from '../api/admin';
import { queryKeys } from '../api/queryKeys';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { SubmissionStatusBadge } from '../components/SubmissionStatusBadge';
import { RejectForm, useApproveSubmission } from '../features/admin/moderation';
import { ExhibitionTile } from '../features/catalog/ExhibitionTile';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { formatDateRangeShort } from '../utils/format';

const { admin: texts } = UI_TEXTS;

const TABLE_MIN_WIDTH = 760;

const STATUS_OPTIONS = [
  {
    value: SUBMISSION_STATUS.PENDING,
    label: UI_TEXTS.submissionStatus.pending,
  },
  {
    value: SUBMISSION_STATUS.APPROVED,
    label: UI_TEXTS.submissionStatus.approved,
  },
  {
    value: SUBMISSION_STATUS.REJECTED,
    label: UI_TEXTS.submissionStatus.rejected,
  },
  { value: SUBMISSION_FILTER_ALL, label: texts.statusAll },
];

function useSubmissionsParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = adminSubmissionsQuerySchema.safeParse(Object.fromEntries(searchParams));
  const params = parsed.success ? parsed.data : adminSubmissionsQuerySchema.parse({});

  function setParams(patch) {
    const next = { ...params, ...patch };
    setSearchParams({ status: next.status, page: String(next.page) });
  }
  return { params, setParams };
}

function SubmissionsTable({ items }) {
  const approve = useApproveSubmission();
  const [rejecting, setRejecting] = useState(null);

  return (
    <Stack gap="md">
      <Table.ScrollContainer minWidth={TABLE_MIN_WIDTH}>
        <Table verticalSpacing="sm" highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{texts.columns.submission}</Table.Th>
              <Table.Th>{texts.columns.author}</Table.Th>
              <Table.Th>{texts.columns.dates}</Table.Th>
              <Table.Th>{texts.columns.status}</Table.Th>
              <Table.Th>{texts.columns.actions}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((submission) => {
              const isPending = submission.status === SUBMISSION_STATUS.PENDING;
              return (
                <Table.Tr key={submission.id}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={buildPath(PAGE_ROUTES.ADMIN_SUBMISSION, {
                        id: submission.id,
                      })}
                      fw={700}
                      c="dark"
                    >
                      {submission.title}
                    </Anchor>
                    <Text size="sm" lineClamp={1}>
                      {submission.address ?? UI_TEXTS.exhibition.addressOnMap}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{submission.author.name}</Text>
                    <Text size="xs" c="dimmed">
                      {submission.author.email}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">
                      {formatDateRangeShort(submission.startDate, submission.endDate)}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <SubmissionStatusBadge status={submission.status} />
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      {isPending && (
                        <Button
                          size="xs"
                          loading={approve.isPending && approve.variables === submission.id}
                          onClick={() => approve.mutate(submission.id)}
                        >
                          {texts.approve}
                        </Button>
                      )}
                      <Button
                        size="xs"
                        variant="default"
                        component={Link}
                        to={buildPath(PAGE_ROUTES.ADMIN_SUBMISSION, {
                          id: submission.id,
                        })}
                      >
                        {UI_TEXTS.more}
                      </Button>
                      {isPending && (
                        <Button
                          size="xs"
                          variant="default"
                          c="var(--app-danger)"
                          onClick={() => setRejecting(submission)}
                        >
                          {texts.reject}
                        </Button>
                      )}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      {rejecting && (
        <RejectForm
          key={rejecting.id}
          submission={rejecting}
          onDone={() => setRejecting(null)}
          onCancel={() => setRejecting(null)}
        />
      )}
    </Stack>
  );
}

function StatsDetails({ stats }) {
  return (
    <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="xl" mt="xl">
      <Stack gap="sm" component="section">
        <Title order={2} fz={20}>
          {texts.topSaved}
        </Title>
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
          {stats.topSaved.map((exhibition) => (
            <ExhibitionTile key={exhibition.id} exhibition={exhibition} />
          ))}
        </SimpleGrid>
      </Stack>
      <Stack gap="sm" component="section">
        <Title order={2} fz={20}>
          {texts.byCategory}
        </Title>
        <Table verticalSpacing="xs">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{texts.columns.category}</Table.Th>
              <Table.Th ta="right">{texts.columns.exhibitions}</Table.Th>
              <Table.Th ta="right">{texts.columns.saved}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {stats.byCategory.map((row) => (
              <Table.Tr key={row.categoryId}>
                <Table.Td>{row.categoryName}</Table.Td>
                <Table.Td ta="right">{row.exhibitionsCount}</Table.Td>
                <Table.Td ta="right">{row.savedTotal}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Stack>
    </SimpleGrid>
  );
}

export function AdminDashboardPage() {
  const { params, setParams } = useSubmissionsParams();
  const query = useQuery({
    queryKey: queryKeys.admin.submissions(params),
    queryFn: () => fetchAdminSubmissions(params),
    placeholderData: keepPreviousData,
  });
  const { data: stats } = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: fetchStats,
  });

  function renderTable() {
    if (query.isPending) return <LoadingState />;
    if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;
    if (query.data.items.length === 0) return <EmptyState title={texts.submissionsEmpty} />;
    const pageCount = Math.ceil(query.data.total / query.data.limit);
    return (
      <>
        <SubmissionsTable items={query.data.items} />
        {pageCount > 1 && (
          <Pagination
            total={pageCount}
            value={params.page}
            onChange={(page) => setParams({ page })}
            aria-label={UI_TEXTS.pagination}
          />
        )}
      </>
    );
  }

  return (
    <>
      <Stack gap="md">
        <SegmentedControl
          aria-label={texts.statusFilterLabel}
          value={params.status}
          onChange={(value) => setParams({ status: value, page: 1 })}
          data={STATUS_OPTIONS}
          style={{ alignSelf: 'flex-start' }}
        />
        {renderTable()}
      </Stack>
      {stats && <StatsDetails stats={stats} />}
    </>
  );
}
