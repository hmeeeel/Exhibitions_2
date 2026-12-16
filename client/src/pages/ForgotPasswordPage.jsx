import { forgotPasswordSchema, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Alert, Anchor, Button, Stack, TextInput } from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMutation } from '@tanstack/react-query';
import { Link } from 'react-router';
import { forgotPassword } from '../api/auth';
import { AuthCard } from '../features/auth/AuthCard';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { auth: texts } = UI_TEXTS;

export function ForgotPasswordPage() {
  const form = useForm({
    initialValues: { email: '' },
    validate: (values) => schemaErrors(forgotPasswordSchema, values),
  });
  const mutation = useMutation({
    mutationFn: forgotPassword,
    onError: (error) => showFormError(form, error),
  });

  return (
    <AuthCard title={texts.forgotTitle} text={mutation.isSuccess ? undefined : texts.forgotText}>
      {mutation.isSuccess ? (
        <Alert color="ultramarine" variant="light" role="status">
          {texts.forgotDone}
        </Alert>
      ) : (
        <form
          onSubmit={form.onSubmit((values) => mutation.mutate(forgotPasswordSchema.parse(values)))}
        >
          <Stack gap="sm">
            <TextInput
              label={texts.email}
              type="email"
              autoComplete="email"
              required
              {...form.getInputProps('email')}
            />
            <Button type="submit" loading={mutation.isPending} fullWidth>
              {texts.forgotSubmit}
            </Button>
          </Stack>
        </form>
      )}
      <Anchor component={Link} to={PAGE_ROUTES.LOGIN} size="sm" fw={600}>
        {texts.backToLogin}
      </Anchor>
    </AuthCard>
  );
}
