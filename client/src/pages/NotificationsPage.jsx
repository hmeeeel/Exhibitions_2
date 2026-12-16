import { buildPath, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Badge, Button, Group, Pagination, Paper, Stack, Text } from '@mantine/core';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../api/notifications';
import { queryKeys } from '../api/queryKeys';
import { FilterCheckbox } from '../components/FilterCheckbox';
import { LoadingState } from '../components/LoadingState';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { formatDateRangeShort, formatDateTime } from '../utils/format';

const { account: texts } = UI_TEXTS;

function NotificationItem({ notification, onRead }) {
  const { exhibition } = notification;
  const isUnread = notification.readAt === null;
  return (
    <Paper withBorder p="sm" bg={isUnread ? 'var(--app-accent-soft)' : undefined}>
      <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
        <Stack gap={2}>
          <Group gap={6}>
            {isUnread && <Badge size="sm">{texts.newBadge}</Badge>}
            <Text size="xs" c="dimmed">
              {formatDateTime(notification.createdAt)}
            </Text>
          </Group>
          <Text size="sm">{UI_TEXTS.newNotificationTitle}</Text>
          <Anchor
            component={Link}
            to={buildPath(PAGE_ROUTES.EXHIBITION, { id: exhibition.id })}
            fw={700}
            // Открыв выставку, пользователь прочитал уведомление.
            onClick={() => isUnread && onRead(notification.id)}
          >
            {exhibition.title}
          </Anchor>
          <Text size="sm" c="dimmed">
            {exhibition.cityName}
            {UI_TEXTS.dot}
            {formatDateRangeShort(exhibition.startDate, exhibition.endDate)}
          </Text>
        </Stack>
        {isUnread && (
          <Button variant="default" size="xs" onClick={() => onRead(notification.id)}>
            {texts.markRead}
          </Button>
        )}
      </Group>
    </Paper>
  );
}

export function NotificationsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const params = { page, unreadOnly };

  const query = useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: () => fetchNotifications(params),
    placeholderData: keepPreviousData,
  });

  // После отметки обновляются и список, и счётчики в шапке и на вкладке.
  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all });
  const markOne = useMutation({
    mutationFn: markNotificationRead,
    onSuccess: refresh,
  });
  const markAll = useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: refresh,
  });

  function handleUnreadOnly(checked) {
    setUnreadOnly(checked);
    setPage(1);
  }

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const { items, total, limit, unreadCount } = query.data;
  const pageCount = Math.ceil(total / limit);

  return (
    <Stack gap="md" maw={760}>
      <Group justify="space-between" gap="sm">
        <FilterCheckbox
          label={texts.unreadOnly}
          checked={unreadOnly}
          onChange={(event) => handleUnreadOnly(event.currentTarget.checked)}
        />
        <Button
          variant="default"
          disabled={unreadCount === 0}
          loading={markAll.isPending}
          onClick={() => markAll.mutate()}
        >
          {texts.markAllRead}
        </Button>
      </Group>
      {items.length === 0 ? (
        <Text c="dimmed">{texts.notificationsEmpty}</Text>
      ) : (
        items.map((notification) => (
          <NotificationItem
            key={notification.id}
            notification={notification}
            onRead={(id) => markOne.mutate(id)}
          />
        ))
      )}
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
