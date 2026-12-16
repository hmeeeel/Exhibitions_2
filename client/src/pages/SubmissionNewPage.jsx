import { buildPath, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import {
  Alert,
  Anchor,
  Box,
  Button,
  Group,
  Pagination,
  Paper,
  Stack,
  Text,
  Title,
} from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { resendVerification } from '../api/auth';
import { fetchCities } from '../api/dictionaries';
import { queryKeys } from '../api/queryKeys';
import { createSubmission, fetchMySubmissions } from '../api/submissions';
import { LoadingState } from '../components/LoadingState';
import { RejectReason } from '../components/RejectReason';
import { SubmissionStatusBadge } from '../components/SubmissionStatusBadge';
import { useAuth } from '../features/auth/authContext';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { ExhibitionForm } from '../features/submissions/ExhibitionForm';
import { formatDateRangeShort, formatMomentDate, formatPlace } from '../utils/format';
import classes from './SubmissionNewPage.module.css';

const { account: texts } = UI_TEXTS;

function VerifyEmailAlert() {
  const resend = useMutation({
    mutationFn: resendVerification,
    onSuccess: () =>
      notifications.show({
        color: 'ultramarine',
        message: UI_TEXTS.verificationSent,
      }),
  });
  return (
    <Alert color="orange" variant="light" title={texts.verifyTitle}>
      <Stack gap="xs" align="flex-start">
        <Text size="sm">{texts.verifyText}</Text>
        <Button
          size="xs"
          variant="default"
          loading={resend.isPending}
          onClick={() => resend.mutate()}
        >
          {UI_TEXTS.resendVerification}
        </Button>
      </Stack>
    </Alert>
  );
}

function SubmissionItem({ submission, cityName }) {
  return (
    <Paper withBorder p="sm">
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="xs">
        <Text fw={700} lh={1.25}>
          {submission.title}
        </Text>
        <SubmissionStatusBadge status={submission.status} />
      </Group>
      <Text size="sm" mt={2}>
        {formatPlace(cityName, submission.address)}
      </Text>
      <Text size="sm" c="dimmed">
        {formatDateRangeShort(submission.startDate, submission.endDate)}
        {UI_TEXTS.dot}
        {texts.sentAt(formatMomentDate(submission.createdAt))}
      </Text>
      {submission.rejectReason && (
        <Box mt="xs">
          <RejectReason reason={submission.rejectReason} />
        </Box>
      )}
      {submission.exhibitionId !== null && (
        <Anchor
          component={Link}
          to={buildPath(PAGE_ROUTES.EXHIBITION, {
            id: submission.exhibitionId,
          })}
          size="sm"
          fw={600}
          mt={4}
          display="inline-block"
        >
          {texts.openExhibition}
        </Anchor>
      )}
    </Paper>
  );
}

function SentSubmissions() {
  const [page, setPage] = useState(1);
  const params = { page };
  const query = useQuery({
    queryKey: queryKeys.mySubmissions(params),
    queryFn: () => fetchMySubmissions(params),
    placeholderData: keepPreviousData,
  });
  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.cities(false),
    queryFn: () => fetchCities(false),
  });
  const cityNames = new Map(cities.map((city) => [city.id, city.name]));

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const { items, total, limit } = query.data;
  if (total === 0) return <Text c="dimmed">{texts.sentEmpty}</Text>;
  const pageCount = Math.ceil(total / limit);

  return (
    <Stack gap="sm">
      {items.map((submission) => (
        <SubmissionItem
          key={submission.id}
          submission={submission}
          cityName={cityNames.get(submission.cityId) ?? ''}
        />
      ))}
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

export function SubmissionNewPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  function handleSuccess() {
    notifications.show({ color: 'ultramarine', message: texts.submissionSent });
    // Новая заявка появится в списке справа и в счётчике вкладки.
    void queryClient.invalidateQueries({
      queryKey: queryKeys.mySubmissionsAll,
    });
  }

  return (
    <div className={classes.layout}>
      <Paper withBorder p={{ base: 'md', sm: 'lg' }} component="section">
        <Stack gap="md">
          <Stack gap={4}>
            <Title order={2} fz={20}>
              {texts.submissionFormTitle}
            </Title>
            <Text size="sm" c="dimmed">
              {texts.submissionFormText}
            </Text>
          </Stack>
          {user && !user.emailVerifiedAt && <VerifyEmailAlert />}
          <ExhibitionForm
            submitLabel={texts.submit}
            onSubmit={createSubmission}
            onSuccess={handleSuccess}
            resetOnSuccess
          />
        </Stack>
      </Paper>

      <Stack gap="sm" component="section">
        <Title order={2} fz={20}>
          {texts.sentTitle}
        </Title>
        <SentSubmissions />
      </Stack>
    </div>
  );
}
