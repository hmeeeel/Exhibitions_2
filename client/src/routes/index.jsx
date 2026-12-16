import { PAGE_ROUTES } from '@app/shared';
import { createBrowserRouter } from 'react-router';
import { AuthProvider } from '../features/auth/AuthProvider';
import { AccountLayout } from '../layouts/AccountLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { RootLayout } from '../layouts/RootLayout';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { AdminExhibitionEditPage } from '../pages/AdminExhibitionEditPage';
import { AdminExhibitionsPage } from '../pages/AdminExhibitionsPage';
import { AdminSubmissionPage } from '../pages/AdminSubmissionPage';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { CatalogPage } from '../pages/CatalogPage';
import { ExhibitionMapPage } from '../pages/ExhibitionMapPage';
import { ExhibitionPage } from '../pages/ExhibitionPage';
import { ForgotPasswordPage } from '../pages/ForgotPasswordPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { NotificationsPage } from '../pages/NotificationsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RegisterPage } from '../pages/RegisterPage';
import { ResetPasswordPage } from '../pages/ResetPasswordPage';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { SavedPage } from '../pages/SavedPage';
import { SubmissionNewPage } from '../pages/SubmissionNewPage';
import { SubscriptionsPage } from '../pages/SubscriptionsPage';
import { VerifyEmailPage } from '../pages/VerifyEmailPage';
import { RequireAdmin } from './RequireAdmin';
import { RequireAuth } from './RequireAuth';
import { RequireGuest } from './RequireGuest';
import { RequireNumericId } from './RequireNumericId';

export const router = createBrowserRouter([
  {
    path: PAGE_ROUTES.HOME,
    // AuthProvider внутри роутера: при истёкшей сессии он переводит на страницу входа.
    element: (
      <AuthProvider>
        <RootLayout />
      </AuthProvider>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      // Все
      { index: true, element: <CatalogPage /> },
      {
        element: <RequireNumericId />,
        children: [
          { path: PAGE_ROUTES.EXHIBITION, element: <ExhibitionPage /> },
          { path: PAGE_ROUTES.EXHIBITION_MAP, element: <ExhibitionMapPage /> },
        ],
      },
      { path: PAGE_ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: PAGE_ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
      { path: PAGE_ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },

      // Только гость
      {
        element: <RequireGuest />,
        children: [
          { path: PAGE_ROUTES.LOGIN, element: <LoginPage /> },
          { path: PAGE_ROUTES.REGISTER, element: <RegisterPage /> },
        ],
      },

      // Пользователь
      {
        element: <RequireAuth />,
        children: [
          {
            // Личный кабинет: общий заголовок и вкладки, страница раздела - внутри.
            element: <AccountLayout />,
            children: [
              { path: PAGE_ROUTES.SAVED, element: <SavedPage /> },
              {
                path: PAGE_ROUTES.SUBMISSION_NEW,
                element: <SubmissionNewPage />,
              },
              {
                path: PAGE_ROUTES.SUBSCRIPTIONS,
                element: <SubscriptionsPage />,
              },
              {
                path: PAGE_ROUTES.NOTIFICATIONS,
                element: <NotificationsPage />,
              },
              { path: PAGE_ROUTES.PROFILE, element: <ProfilePage /> },
            ],
          },
        ],
      },

      // Администратор
      {
        element: <RequireAdmin />,
        children: [
          {
            // Панель администратора: сводка и вкладки «Заявки», «Выставки», «Пользователи».
            element: <AdminLayout />,
            children: [
              { path: PAGE_ROUTES.ADMIN, element: <AdminDashboardPage /> },
              {
                path: PAGE_ROUTES.ADMIN_EXHIBITIONS,
                element: <AdminExhibitionsPage />,
              },
              { path: PAGE_ROUTES.ADMIN_USERS, element: <AdminUsersPage /> },
            ],
          },
          // Карточка заявки и форма выставки - отдельные страницы, без сводки и вкладок.
          {
            path: PAGE_ROUTES.ADMIN_EXHIBITION_NEW,
            element: <AdminExhibitionEditPage />,
          },
          {
            element: <RequireNumericId />,
            children: [
              {
                path: PAGE_ROUTES.ADMIN_SUBMISSION,
                element: <AdminSubmissionPage />,
              },
              {
                path: PAGE_ROUTES.ADMIN_EXHIBITION_EDIT,
                element: <AdminExhibitionEditPage />,
              },
            ],
          },
        ],
      },

      { path: PAGE_ROUTES.NOT_FOUND, element: <NotFoundPage /> },
    ],
  },
]);
