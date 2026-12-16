import {
  ERROR_CODES,
  FIELD_RULES,
  PAGE_ROUTES,
  resetPasswordSchema,
  UI_TEXTS,
  VALIDATION_MESSAGES,
} from '@app/shared';
import { Alert, Button, Stack } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { resetPassword } from '../api/auth';
import { ApiError } from '../api/http';
import { PasswordField } from '../components/PasswordField';
import { AuthCard } from '../features/auth/AuthCard';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { auth: texts } = UI_TEXTS;

function InvalidLink() {
  return (
    <AuthCard title={texts.linkInvalidTitle} text={texts.resetInvalidText}>
      <Button component={Link} to={PAGE_ROUTES.FORGOT_PASSWORD}>
        {texts.requestNewLink}
      </Button>
    </AuthCard>
  );
}

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const form = useForm({
    initialValues: { newPassword: '', confirmPassword: '' },
    validate: (values) => {
      const errors = schemaErrors(resetPasswordSchema, {
        token,
        newPassword: values.newPassword,
      });
      if (values.confirmPassword !== values.newPassword) {
        errors.confirmPassword = VALIDATION_MESSAGES.passwordsMismatch;
      }
      return errors;
    },
  });

  const mutation = useMutation({
    mutationFn: resetPassword,
    onSuccess: async () => {
      notifications.show({ color: 'ultramarine', message: texts.resetDone });
      await navigate(PAGE_ROUTES.LOGIN, { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.code === ERROR_CODES.INVALID_RESET_TOKEN) return;
      showFormError(form, error);
    },
  });

  const linkRejected =
    mutation.error instanceof ApiError && mutation.error.code === ERROR_CODES.INVALID_RESET_TOKEN;
  if (!token || linkRejected) return <InvalidLink />;

  return (
    <AuthCard title={texts.resetTitle} text={texts.resetText}>
      <form
        onSubmit={form.onSubmit((values) =>
          mutation.mutate({ token, newPassword: values.newPassword }),
        )}
      >
        <Stack gap="sm">
          <PasswordField
            label={texts.newPassword}
            description={texts.passwordHint}
            autoComplete="new-password"
            maxLength={FIELD_RULES.password.max}
            required
            {...form.getInputProps('newPassword')}
          />
          <PasswordField
            label={texts.confirmPassword}
            autoComplete="new-password"
            maxLength={FIELD_RULES.password.max}
            required
            {...form.getInputProps('confirmPassword')}
          />
          {form.errors.token && (
            <Alert color="red" variant="light">
              {form.errors.token}
            </Alert>
          )}
          <Button type="submit" loading={mutation.isPending} fullWidth>
            {texts.resetSubmit}
          </Button>
        </Stack>
      </form>
    </AuthCard>
  );
}
