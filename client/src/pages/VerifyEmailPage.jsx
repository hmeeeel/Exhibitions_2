import { ERROR_CODES, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Button, Group, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { resendVerification, verifyEmail } from '../api/auth';
import { ApiError } from '../api/http';
import { queryKeys } from '../api/queryKeys';
import { AuthCard } from '../features/auth/AuthCard';
import { useAuth } from '../features/auth/authContext';

const { auth: texts } = UI_TEXTS;

async function confirmEmail(token) {
  try {
    await verifyEmail({ token });
  } catch (error) {
    if (!(error instanceof ApiError && error.code === ERROR_CODES.ALREADY_VERIFIED)) throw error;
  }
  return true;
}

export function VerifyEmailPage() {
  const { user, refetchUser } = useAuth();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const query = useQuery({
    queryKey: queryKeys.verifyEmail(token),
    queryFn: async () => {
      const result = await confirmEmail(token);
      if (user) await refetchUser();
      return result;
    },
    enabled: Boolean(token),
    retry: false,
    staleTime: Number.POSITIVE_INFINITY,
  });

  const resend = useMutation({
    mutationFn: resendVerification,
    onSuccess: () =>
      notifications.show({
        color: 'ultramarine',
        message: UI_TEXTS.verificationSent,
      }),
  });

  if (token && query.isPending) {
    return (
      <AuthCard title={UI_TEXTS.pages.verifyEmail.title}>
        <Text role="status">{texts.verifyChecking}</Text>
      </AuthCard>
    );
  }

  if (query.isSuccess) {
    return (
      <AuthCard title={texts.verifiedTitle} text={texts.verifiedText}>
        <Group gap="xs">
          <Button component={Link} to={PAGE_ROUTES.HOME}>
            {UI_TEXTS.toCatalog}
          </Button>
        </Group>
      </AuthCard>
    );
  }

  return (
    <AuthCard title={texts.linkInvalidTitle} text={texts.verifyInvalidText}>
      {user ? (
        <Button loading={resend.isPending} onClick={() => resend.mutate()}>
          {UI_TEXTS.resendVerification}
        </Button>
      ) : (
        <>
          <Text size="sm">{texts.loginToResend}</Text>
          <Button component={Link} to={PAGE_ROUTES.LOGIN}>
            {texts.toLogin}
          </Button>
        </>
      )}
    </AuthCard>
  );
}
