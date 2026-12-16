import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { useQuery } from '@tanstack/react-query';
import { Outlet } from 'react-router';
import { queryKeys } from '../api/queryKeys';
import { fetchSaved } from '../api/saved';
import { fetchMySubmissions } from '../api/submissions';
import { PageTitle } from '../components/PageTitle';
import { SectionTabs } from '../components/SectionTabs';
import { useAuth } from '../features/auth/authContext';
import { useUnreadCount } from '../features/notifications/useUnreadCount';

const { account: texts } = UI_TEXTS;

const COUNT_ONLY = { limit: 1 };

export function AccountLayout() {
  const { user } = useAuth();
  const unread = useUnreadCount();
  const { data: saved } = useQuery({
    queryKey: queryKeys.exhibitions.saved(COUNT_ONLY),
    queryFn: () => fetchSaved(COUNT_ONLY),
  });
  const { data: submissions } = useQuery({
    queryKey: queryKeys.mySubmissions(COUNT_ONLY),
    queryFn: () => fetchMySubmissions(COUNT_ONLY),
  });

  return (
    <>
      <PageTitle
        title={texts.title}
        subtitle={user ? `${user.name}${UI_TEXTS.dot}${user.email}` : undefined}
      />
      <SectionTabs
        label={texts.tabsLabel}
        tabs={[
          {
            to: PAGE_ROUTES.SAVED,
            label: texts.tabs.saved,
            count: saved?.total,
          },
          {
            to: PAGE_ROUTES.SUBMISSION_NEW,
            label: texts.tabs.submissions,
            count: submissions?.total,
          },
          { to: PAGE_ROUTES.SUBSCRIPTIONS, label: texts.tabs.subscriptions },
          {
            to: PAGE_ROUTES.NOTIFICATIONS,
            label: texts.tabs.notifications,
            count: unread,
          },
          { to: PAGE_ROUTES.PROFILE, label: texts.tabs.profile },
        ]}
      />
      <Outlet />
    </>
  );
}
