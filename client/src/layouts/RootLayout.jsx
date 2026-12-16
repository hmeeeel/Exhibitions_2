import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { AppShell, Avatar, Badge, Button, Container, Group, Menu, Text } from '@mantine/core';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../features/auth/authContext';
import { useLiveSocket } from '../features/live/useLiveSocket';
import { useUnreadCount } from '../features/notifications/useUnreadCount';
import { initials } from '../utils/format';
import { canSee, HEADER_ITEMS, isActive, NAV_ITEMS } from './navigation';
import classes from './RootLayout.module.css';

const HEADER_HEIGHT = 64;
const BOTTOM_NAV_HEIGHT = 60;

function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  if (!user) return null;

  async function handleLogout() {
    await navigate(PAGE_ROUTES.HOME);
    await logout();
  }

  return (
    <Menu position="bottom-end" width={240}>
      <Menu.Target>
        {/* Кружок с инициалами - это текст, а не значок. */}
        <Avatar
          component="button"
          type="button"
          color="dark"
          variant="filled"
          radius="xl"
          className={classes.avatar}
          aria-label={UI_TEXTS.nav.userMenu}
        >
          {initials(user.name)}
        </Avatar>
      </Menu.Target>
      <Menu.Dropdown>
        <Menu.Label>
          <Text size="sm" c="dark" fw={600} truncate>
            {user.name}
          </Text>
          <Text size="xs" c="dimmed" truncate>
            {user.email}
          </Text>
        </Menu.Label>
        <Menu.Divider />
        <Menu.Item component={Link} to={PAGE_ROUTES.PROFILE}>
          {UI_TEXTS.nav.profile}
        </Menu.Item>
        <Menu.Item onClick={handleLogout}>{UI_TEXTS.nav.logout}</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}

/** Ссылка раздела со счётчиком непрочитанных уведомлений (если он нужен этому пункту). */
function NavItemLink({ item, className }) {
  const { pathname } = useLocation();
  const unread = useUnreadCount();
  const count = item.withUnread ? unread : 0;
  return (
    <Link
      to={item.to}
      className={className}
      aria-current={isActive(item, pathname) ? 'page' : undefined}
      // Число без пояснения программа чтения с экрана произнесла бы непонятно.
      aria-label={count > 0 ? `${item.label}, ${UI_TEXTS.nav.unread(count)}` : undefined}
    >
      <span className={classes.shortLabel}>{item.shortLabel}</span>
      <span className={classes.fullLabel}>{item.label}</span>
      {count > 0 && (
        <Badge size="sm" ml={6} aria-hidden>
          {count}
        </Badge>
      )}
    </Link>
  );
}

function Header() {
  const { user } = useAuth();
  return (
    <Container size="xl" h="100%" px="md">
      <Group h="100%" justify="space-between" wrap="nowrap">
        <Group gap="lg" wrap="nowrap" h="100%">
          <Link to={PAGE_ROUTES.HOME} className={classes.logo}>
            <span className={classes.logoMark} aria-hidden />
            <Text fz={20} fw={800} lh={1}>
              {UI_TEXTS.appName}
            </Text>
          </Link>

          <Group
            h="100%"
            gap={4}
            visibleFrom="sm"
            component="nav"
            aria-label={UI_TEXTS.nav.main}
            wrap="nowrap"
          >
            {HEADER_ITEMS.filter((item) => canSee(item, user)).map((item) => (
              <NavItemLink key={item.to} item={item} className={classes.headerLink} />
            ))}
          </Group>
        </Group>

        <Group gap="xs" wrap="nowrap">
          {user ? (
            <UserMenu />
          ) : (
            <>
              <Button component={Link} to={PAGE_ROUTES.LOGIN} variant="subtle" color="dark">
                {UI_TEXTS.nav.login}
              </Button>
              <Button component={Link} to={PAGE_ROUTES.REGISTER} visibleFrom="sm">
                {UI_TEXTS.nav.register}
              </Button>
            </>
          )}
        </Group>
      </Group>
    </Container>
  );
}

function BottomNav() {
  const { user } = useAuth();
  return (
    <Group h="100%" gap={0} wrap="nowrap" component="nav" aria-label={UI_TEXTS.nav.main}>
      {NAV_ITEMS.filter((item) => canSee(item, user)).map((item) => (
        <NavItemLink key={item.to} item={item} className={classes.bottomLink} />
      ))}
    </Group>
  );
}

export function RootLayout() {
  // Уведомления и живые обновления данных на любой странице приложения (и у гостя).
  useLiveSocket();
  return (
    <AppShell
      header={{ height: HEADER_HEIGHT }}
      // На широких экранах нижней панели нет (высота 0), на узких она занимает место внизу.
      footer={{ height: { base: BOTTOM_NAV_HEIGHT, sm: 0 } }}
      padding={0}
    >
      <AppShell.Header>
        <Header />
      </AppShell.Header>

      <AppShell.Main>
        <Container size="xl" px="md" py={{ base: 'md', sm: 'lg' }}>
          <Outlet />
        </Container>
      </AppShell.Main>

      <AppShell.Footer hiddenFrom="sm">
        <BottomNav />
      </AppShell.Footer>
    </AppShell>
  );
}
