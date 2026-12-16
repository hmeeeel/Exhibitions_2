import { buildPath, PAGE_ROUTES, SUBMISSION_STATUS, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Divider, Group, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { fetchAdminSubmission } from '../api/admin';
import { fetchCategories, fetchCities } from '../api/dictionaries';
import { queryKeys } from '../api/queryKeys';
import { ExhibitionCover } from '../components/ExhibitionCover';
import { Facts } from '../components/Facts';
import { LoadingState } from '../components/LoadingState';
import { PageTitle } from '../components/PageTitle';
import { RejectReason } from '../components/RejectReason';
import { SubmissionStatusBadge } from '../components/SubmissionStatusBadge';
import { RejectForm, useApproveSubmission } from '../features/admin/moderation';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { MiniMap } from '../features/map/MiniMap';
import { formatDateRange, formatDateTime, formatPrice } from '../utils/format';
import { useIdParam } from '../utils/useIdParam';
import classes from './ExhibitionPage.module.css';

const { admin: texts, exhibition: labels } = UI_TEXTS;

const COVER_RATIO = 0.95;

export function AdminSubmissionPage() {
  const id = useIdParam() ?? 0;
  const [rejecting, setRejecting] = useState(false);
  const query = useQuery({
    queryKey: queryKeys.admin.submission(id),
    queryFn: () => fetchAdminSubmission(id),
  });

  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.cities(false),
    queryFn: () => fetchCities(false),
  });
  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
  });
  const approve = useApproveSubmission();

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const submission = query.data;
  const isPending = submission.status === SUBMISSION_STATUS.PENDING;
  const cityName = cities.find((city) => city.id === submission.cityId)?.name ?? '';
  const categoryName =
    categories.find((category) => category.id === submission.categoryId)?.name ?? '';

  return (
    <>
      <Anchor component={Link} to={PAGE_ROUTES.ADMIN} size="sm" fw={600}>
        {texts.backToAdmin}
      </Anchor>

      <div className={classes.layout}>
        <ExhibitionCover
          id={submission.id}
          imageUrl={submission.imageUrl}
          alt={submission.title}
          ratio={COVER_RATIO}
          radius="lg"
        />

        <Stack gap="md">
          <Group gap="xs">
            <SubmissionStatusBadge status={submission.status} />
          </Group>
          <div className={classes.title}>
            <PageTitle title={submission.title} />
          </div>
          {submission.description && (
            <Text className={classes.description}>{submission.description}</Text>
          )}

          <Divider />
          <Facts
            items={[
              {
                label: texts.columns.author,
                value: `${submission.author.name}${UI_TEXTS.dot}${submission.author.email}`,
              },
              {
                label: texts.submittedAt,
                value: formatDateTime(submission.createdAt),
              },
              ...(submission.reviewedAt
                ? [
                    {
                      label: texts.reviewedAt,
                      value: formatDateTime(submission.reviewedAt),
                    },
                  ]
                : []),
              { label: labels.category, value: categoryName },
              {
                label: labels.dates,
                value: formatDateRange(submission.startDate, submission.endDate),
              },
              { label: labels.city, value: cityName },
              {
                label: labels.address,
                value: submission.address ?? UI_TEXTS.exhibition.addressOnMap,
              },
              { label: labels.price, value: formatPrice(submission.price) },
            ]}
          />
          <Divider />

          {submission.rejectReason && <RejectReason reason={submission.rejectReason} />}

          {isPending && !rejecting && (
            <Group gap="xs">
              <Button loading={approve.isPending} onClick={() => approve.mutate(submission.id)}>
                {texts.approve}
              </Button>
              <Button variant="default" c="var(--app-danger)" onClick={() => setRejecting(true)}>
                {texts.reject}
              </Button>
            </Group>
          )}
          {isPending && rejecting && (
            <RejectForm
              submission={submission}
              onDone={() => setRejecting(false)}
              onCancel={() => setRejecting(false)}
            />
          )}
          {submission.exhibitionId !== null && (
            <Button
              variant="default"
              component={Link}
              to={buildPath(PAGE_ROUTES.EXHIBITION, {
                id: submission.exhibitionId,
              })}
              style={{ alignSelf: 'flex-start' }}
            >
              {UI_TEXTS.account.openExhibition}
            </Button>
          )}

          {submission.lat !== null && submission.lng !== null && (
            <MiniMap lat={submission.lat} lng={submission.lng} label={submission.title} />
          )}
        </Stack>
      </div>
    </>
  );
}
