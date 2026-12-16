import { loginSchema, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Group, Stack, Text, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMutation } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { login } from '../api/auth';
import { PasswordField } from '../components/PasswordField';
import { AuthCard } from '../features/auth/AuthCard';
import { useAuth } from '../features/auth/authContext';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { auth: texts } = UI_TEXTS;

export function LoginPage() {
  const { setUser } = useAuth();
  // Ссылка «Зарегистрироваться» сохраняет ?next=, чтобы после регистрации вернуться туда же.
  const [searchParams] = useSearchParams();
  const registerLink =
    searchParams.size > 0 ? `${PAGE_ROUTES.REGISTER}?${searchParams}` : PAGE_ROUTES.REGISTER;

  const form = useForm({
    initialValues: { email: '', password: '' },
    validate: (values) => schemaErrors(loginSchema, values),
  });

  const mutation = useMutation({
    mutationFn: login,
    onSuccess: (user) => setUser(user),
    onError: (error) => showFormError(form, error),
  });

  return (
    <AuthCard title={texts.loginTitle} text={texts.loginText}>
      <form onSubmit={form.onSubmit((values) => mutation.mutate(loginSchema.parse(values)))}>
        <Stack gap="sm">
          <TextInput
            label={texts.email}
            type="email"
            autoComplete="email"
            required
            {...form.getInputProps('email')}
          />
          <PasswordField
            label={texts.password}
            autoComplete="current-password"
            required
            {...form.getInputProps('password')}
          />
          <Anchor component={Link} to={PAGE_ROUTES.FORGOT_PASSWORD} size="sm">
            {texts.forgot}
          </Anchor>
          <Button type="submit" loading={mutation.isPending} fullWidth>
            {texts.loginSubmit}
          </Button>
        </Stack>
      </form>
      <Group gap={6}>
        <Text size="sm" c="dimmed">
          {texts.noAccount}
        </Text>
        <Anchor component={Link} to={registerLink} size="sm" fw={600}>
          {texts.toRegister}
        </Anchor>
      </Group>
    </AuthCard>
  );
}
