import { NOTICE_LONG_MS, PAGE_ROUTES, registerSchema, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Group, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { register } from '../api/auth';
import { PasswordField } from '../components/PasswordField';
import { AuthCard } from '../features/auth/AuthCard';
import { useAuth } from '../features/auth/authContext';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { auth: texts } = UI_TEXTS;

export function RegisterPage() {
  const { setUser } = useAuth();
  // Ссылка «Войти» сохраняет ?next=, чтобы после входа вернуться туда же.
  const [searchParams] = useSearchParams();
  const loginLink =
    searchParams.size > 0 ? `${PAGE_ROUTES.LOGIN}?${searchParams}` : PAGE_ROUTES.LOGIN;

  const form = useForm({
    initialValues: { email: '', name: '', password: '' },
    validate: (values) => schemaErrors(registerSchema, values),
  });

  const mutation = useMutation({
    mutationFn: register,
    onSuccess: (user) => {
      notifications.show({
        color: 'ultramarine',
        title: texts.registeredTitle,
        message: texts.registeredText(user.email),
        autoClose: NOTICE_LONG_MS,
      });
      setUser(user);
    },
    onError: (error) => showFormError(form, error),
  });

  return (
    <AuthCard title={texts.registerTitle} text={texts.registerText}>
      <form onSubmit={form.onSubmit((values) => mutation.mutate(registerSchema.parse(values)))}>
        <Stack gap="sm">
          <TextInput
            label={texts.email}
            type="email"
            autoComplete="email"
            required
            {...form.getInputProps('email')}
          />
          <TextInput
            label={texts.name}
            autoComplete="name"
            required
            {...form.getInputProps('name')}
          />
          <PasswordField
            label={texts.password}
            description={texts.passwordHint}
            autoComplete="new-password"
            required
            {...form.getInputProps('password')}
          />
          <Button type="submit" loading={mutation.isPending} fullWidth>
            {texts.registerSubmit}
          </Button>
        </Stack>
      </form>
      <Group gap={6}>
        <Text size="sm" c="dimmed">
          {texts.hasAccount}
        </Text>
        <Anchor component={Link} to={loginLink} size="sm" fw={600}>
          {texts.toLogin}
        </Anchor>
      </Group>
    </AuthCard>
  );
}
