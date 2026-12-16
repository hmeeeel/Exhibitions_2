import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Button, Paper, SimpleGrid, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { Link, Outlet } from 'react-router';
import { fetchStats } from '../api/admin';
import { queryKeys } from '../api/queryKeys';
import { PageTitle } from '../components/PageTitle';
import { SectionTabs } from '../components/SectionTabs';

const { admin: texts } = UI_TEXTS;

function StatCard({ label, value, accent }) {
  return (
    <Paper withBorder p="md">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      {/* Пока сводка загружается, число пустое, но высота карточки та же. */}
      <Text fz={34} fw={800} lh={1.1} mih={38} c={accent ? 'var(--app-warning)' : undefined}>
        {value}
      </Text>
    </Paper>
  );
}

export function AdminLayout() {
  const { data: stats } = useQuery({
    queryKey: queryKeys.admin.stats,
    queryFn: fetchStats,
  });

  return (
    <>
      <PageTitle
        title={texts.title}
        subtitle={texts.subtitle}
        action={
          <Button component={Link} to={PAGE_ROUTES.ADMIN_EXHIBITION_NEW}>
            {texts.addExhibition}
          </Button>
        }
      />
      <SimpleGrid cols={{ base: 2, md: 4 }} spacing="sm" mb="lg">
        <StatCard label={texts.stats.pending} value={stats?.pendingSubmissions} accent />
        <StatCard label={texts.stats.total} value={stats?.exhibitionsTotal} />
        <StatCard label={texts.stats.active} value={stats?.exhibitionsActive} />
        <StatCard label={texts.stats.users} value={stats?.usersTotal} />
      </SimpleGrid>
      <SectionTabs
        label={texts.tabsLabel}
        tabs={[
          {
            to: PAGE_ROUTES.ADMIN,
            label: texts.tabs.submissions,
            count: stats?.pendingSubmissions,
          },
          { to: PAGE_ROUTES.ADMIN_EXHIBITIONS, label: texts.tabs.exhibitions },
          { to: PAGE_ROUTES.ADMIN_USERS, label: texts.tabs.users },
        ]}
      />
      <Outlet />
    </>
  );
}
