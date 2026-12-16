import { BRAND_COLORS, ROLES, UI_TEXTS } from '@app/shared';
import { Badge, Button, Group, Pagination, Select, Stack, Table, Text } from '@mantine/core';
import { modals } from '@mantine/modals';
import { notifications } from '@mantine/notifications';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { deleteUser, fetchAdminUsers, updateUser } from '../api/admin';
import { queryKeys } from '../api/queryKeys';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { SearchForm } from '../components/SearchForm';
import badges from '../components/StatusBadges.module.css';
import { useSearchPage } from '../features/admin/useSearchPage';
import { useAuth } from '../features/auth/authContext';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { formatMomentDate } from '../utils/format';

const { admin: texts } = UI_TEXTS;

const SEARCH_WIDTH = 520;

const TABLE_MIN_WIDTH = 820;
const ROLE_SELECT_WIDTH = 170;

const ROLE_OPTIONS = Object.values(ROLES).map((role) => ({
  value: role,
  label: texts.roles[role],
}));

function UserRow({ user, isSelf, isBlockPending, onUpdate, onDelete }) {
  return (
    <Table.Tr>
      <Table.Td>
        <Text size="sm" fw={700}>
          {user.name}
        </Text>
        <Text size="xs" c="dimmed">
          {user.email}
          {!user.emailVerifiedAt && `${UI_TEXTS.dot}${texts.notVerified}`}
        </Text>
      </Table.Td>
      <Table.Td>
        {isSelf ? (
          <Text size="sm">{texts.roles[user.role]}</Text>
        ) : (
          <Select
            size="xs"
            w={ROLE_SELECT_WIDTH}
            aria-label={texts.roleLabel(user.name)}
            data={ROLE_OPTIONS}
            value={user.role}
            allowDeselect={false}
            onChange={(value) => {
              const role = Object.values(ROLES).find((item) => item === value);
              if (role && role !== user.role) onUpdate({ role });
            }}
          />
        )}
      </Table.Td>
      <Table.Td>
        <Badge size="sm" tt="none" className={user.isBlocked ? badges.rejected : badges.approved}>
          {user.isBlocked ? texts.blocked : texts.active}
        </Badge>
      </Table.Td>
      <Table.Td>
        <Text size="sm">{formatMomentDate(user.createdAt)}</Text>
      </Table.Td>
      <Table.Td>
        {isSelf ? (
          <Text size="sm" c="dimmed">
            {texts.you}
          </Text>
        ) : (
          <Group gap="xs" wrap="nowrap">
            <Button
              size="xs"
              variant="default"
              loading={isBlockPending}
              onClick={() => onUpdate({ isBlocked: !user.isBlocked })}
            >
              {user.isBlocked ? texts.unblock : texts.block}
            </Button>
            <Button size="xs" variant="default" c="var(--app-danger)" onClick={onDelete}>
              {UI_TEXTS.delete}
            </Button>
          </Group>
        )}
      </Table.Td>
    </Table.Tr>
  );
}

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const { q, page, setSearch, setPage } = useSearchPage();
  const params = { q: q || undefined, page };
  const query = useQuery({
    queryKey: queryKeys.admin.users(params),
    queryFn: () => fetchAdminUsers(params),
    placeholderData: keepPreviousData,
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });

  const update = useMutation({
    mutationFn: ({ id, ...input }) => updateUser(id, input),
    onSuccess: () => {
      notifications.show({ color: 'ultramarine', message: texts.userUpdated });
      void refresh();
    },
  });

  const remove = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      notifications.show({ color: 'ultramarine', message: texts.userDeleted });
      void refresh();
    },
  });

  function confirmDelete(user) {
    modals.openConfirmModal({
      title: texts.deleteUserTitle,
      children: <Text size="sm">{texts.deleteUserText(user.name)}</Text>,
      labels: { confirm: UI_TEXTS.delete, cancel: UI_TEXTS.cancel },
      confirmProps: { color: BRAND_COLORS.danger },
      onConfirm: () => remove.mutate(user.id),
    });
  }

  function renderTable() {
    if (query.isPending) return <LoadingState />;
    if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;
    const { items, total, limit } = query.data;
    if (items.length === 0) return <EmptyState title={texts.usersEmpty} />;
    const pageCount = Math.ceil(total / limit);

    return (
      <>
        <Table.ScrollContainer minWidth={TABLE_MIN_WIDTH}>
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{texts.columns.user}</Table.Th>
                <Table.Th>{texts.columns.role}</Table.Th>
                <Table.Th>{texts.columns.status}</Table.Th>
                <Table.Th>{texts.columns.registered}</Table.Th>
                <Table.Th>{texts.columns.actions}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {items.map((user) => (
                <UserRow
                  key={user.id}
                  user={user}
                  isSelf={user.id === currentUser?.id}
                  isBlockPending={
                    update.isPending &&
                    update.variables.id === user.id &&
                    update.variables.isBlocked !== undefined
                  }
                  onUpdate={(input) => update.mutate({ id: user.id, ...input })}
                  onDelete={() => confirmDelete(user)}
                />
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
        placeholder={texts.searchUsers}
        label={texts.searchUsers}
        onSearch={setSearch}
        maw={SEARCH_WIDTH}
      />
      {renderTable()}
    </Stack>
  );
}
