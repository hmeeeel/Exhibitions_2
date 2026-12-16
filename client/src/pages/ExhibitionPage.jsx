import { buildPath, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Divider, Group, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'react-router';
import { fetchExhibition } from '../api/exhibitions';
import { queryKeys } from '../api/queryKeys';
import { createSubscription, deleteSubscription, fetchSubscriptions } from '../api/subscriptions';
import { ExhibitionCover } from '../components/ExhibitionCover';
import { Facts } from '../components/Facts';
import { LoadingState } from '../components/LoadingState';
import { PageTitle } from '../components/PageTitle';
import { StatusBadges } from '../components/StatusBadges';
import { useAuth } from '../features/auth/authContext';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { SaveButton } from '../features/exhibition/SaveButton';
import { MiniMap } from '../features/map/MiniMap';
import { formatDateRange, formatPrice } from '../utils/format';
import { buildLoginPath } from '../utils/safeNext';
import { useIdParam } from '../utils/useIdParam';
import classes from './ExhibitionPage.module.css';

const { exhibition: texts } = UI_TEXTS;

const COVER_RATIO = 0.95;

function findCategorySubscription(subscriptions, categoryId) {
  return subscriptions?.find((item) => item.category?.id === categoryId && item.city === null);
}

function CategorySubscribeButton({ exhibition }) {
  const { user } = useAuth();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: subscriptions } = useQuery({
    queryKey: queryKeys.subscriptions,
    queryFn: fetchSubscriptions,
    enabled: Boolean(user),
  });
  const current = findCategorySubscription(subscriptions, exhibition.categoryId);

  const toggle = useMutation({
    mutationFn: async () => {
      if (current) await deleteSubscription(current.id);
      else
        await createSubscription({
          categoryId: exhibition.categoryId,
          cityId: null,
        });
    },
    onSuccess: () => {
      const message = current
        ? texts.unsubscribed(exhibition.categoryName)
        : texts.subscribed(exhibition.categoryName);
      notifications.show({ color: 'ultramarine', message });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions }),
  });

  if (!user) {
    return (
      <Button
        variant="default"
        component={Link}
        to={buildLoginPath(location.pathname + location.search)}
      >
        {texts.subscribe(exhibition.categoryName)}
      </Button>
    );
  }
  return (
    <Button
      variant="default"
      loading={toggle.isPending}
      disabled={subscriptions === undefined}
      aria-pressed={Boolean(current)}
      onClick={() => toggle.mutate()}
    >
      {current
        ? texts.unsubscribe(exhibition.categoryName)
        : texts.subscribe(exhibition.categoryName)}
    </Button>
  );
}

export function ExhibitionPage() {
  const id = useIdParam() ?? 0;
  const query = useQuery({
    queryKey: queryKeys.exhibitions.detail(id),
    queryFn: () => fetchExhibition(id),
  });

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const exhibition = query.data;
  const hasPoint = exhibition.lat !== null && exhibition.lng !== null;

  return (
    <>
      <Anchor component={Link} to={PAGE_ROUTES.HOME} size="sm" fw={600}>
        {texts.back}
      </Anchor>

      <div className={classes.layout}>
        <ExhibitionCover
          id={exhibition.id}
          imageUrl={exhibition.imageUrl}
          alt={exhibition.title}
          ratio={COVER_RATIO}
          radius="lg"
        />

        <Stack gap="md">
          <StatusBadges
            startDate={exhibition.startDate}
            endDate={exhibition.endDate}
            categoryName={exhibition.categoryName}
          />
          <div className={classes.title}>
            <PageTitle title={exhibition.title} />
          </div>
          {exhibition.description && (
            <Text className={classes.description}>{exhibition.description}</Text>
          )}

          <Divider />
          <Facts
            items={[
              {
                label: texts.dates,
                value: formatDateRange(exhibition.startDate, exhibition.endDate),
              },
              { label: texts.city, value: exhibition.cityName },
              {
                label: texts.address,
                value: exhibition.address ?? texts.addressOnMap,
              },
              { label: texts.price, value: formatPrice(exhibition.price) },
            ]}
          />
          <Divider />

          <Group gap="xs">
            <SaveButton
              exhibitionId={exhibition.id}
              isSaved={exhibition.isSaved}
              emphasis="filled"
            />
            {hasPoint && (
              <Button
                variant="default"
                component={Link}
                to={buildPath(PAGE_ROUTES.EXHIBITION_MAP, {
                  id: exhibition.id,
                })}
              >
                {texts.showOnMap}
              </Button>
            )}
            <CategorySubscribeButton exhibition={exhibition} />
          </Group>

          {exhibition.lat !== null && exhibition.lng !== null && (
            <MiniMap lat={exhibition.lat} lng={exhibition.lng} label={exhibition.title} />
          )}
        </Stack>
      </div>
    </>
  );
}
