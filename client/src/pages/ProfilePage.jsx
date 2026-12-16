import {
  FIELD_RULES,
  newPasswordField,
  UI_TEXTS,
  updateProfileSchema,
  VALIDATION_MESSAGES,
} from '@app/shared';
import { Badge, Button, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation } from '@tanstack/react-query';
import { resendVerification, updateProfile } from '../api/auth';
import { PasswordField } from '../components/PasswordField';
import badges from '../components/StatusBadges.module.css';
import { useAuth } from '../features/auth/authContext';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { account: texts } = UI_TEXTS;

function Section({ title, children }) {
  return (
    <Paper withBorder p={{ base: 'md', sm: 'lg' }} component="section">
      <Stack gap="sm">
        <Title order={2} fz={18}>
          {title}
        </Title>
        {children}
      </Stack>
    </Paper>
  );
}

function NameForm() {
  const { user, setUser } = useAuth();
  const form = useForm({
    initialValues: { name: user?.name ?? '' },
    validate: (values) => schemaErrors(updateProfileSchema, values),
  });
  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      setUser(updated);
      form.resetDirty({ name: updated.name });
      notifications.show({ color: 'ultramarine', message: texts.nameSaved });
    },
    onError: (error) => showFormError(form, error),
  });

  return (
    <form onSubmit={form.onSubmit((values) => mutation.mutate(updateProfileSchema.parse(values)))}>
      <Group align="flex-end" gap="sm">
        <TextInput
          label={UI_TEXTS.auth.name}
          autoComplete="name"
          maxLength={FIELD_RULES.userName.max}
          required
          flex={1}
          miw={220}
          {...form.getInputProps('name')}
        />
        <Button type="submit" loading={mutation.isPending} disabled={!form.isDirty()}>
          {texts.saveName}
        </Button>
      </Group>
    </form>
  );
}

function PasswordForm() {
  const { setUser } = useAuth();
  const form = useForm({
    initialValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    validate: (values) => {
      const errors = {};
      if (!values.currentPassword) errors.currentPassword = VALIDATION_MESSAGES.required;
      const newPassword = newPasswordField.safeParse(values.newPassword);
      if (!newPassword.success) {
        errors.newPassword = newPassword.error.issues[0]?.message ?? VALIDATION_MESSAGES.required;
      }
      if (values.confirmPassword !== values.newPassword) {
        errors.confirmPassword = VALIDATION_MESSAGES.passwordsMismatch;
      }
      return errors;
    },
  });
  const mutation = useMutation({
    mutationFn: updateProfile,
    onSuccess: (updated) => {
      setUser(updated);
      form.reset();
      notifications.show({
        color: 'ultramarine',
        message: texts.passwordChanged,
      });
    },
    onError: (error) => showFormError(form, error),
  });

  return (
    <form
      onSubmit={form.onSubmit((values) =>
        mutation.mutate({
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        }),
      )}
    >
      <Stack gap="sm" maw={420}>
        <PasswordField
          label={texts.currentPassword}
          autoComplete="current-password"
          required
          {...form.getInputProps('currentPassword')}
        />
        <PasswordField
          label={UI_TEXTS.auth.newPassword}
          description={UI_TEXTS.auth.passwordHint}
          autoComplete="new-password"
          required
          {...form.getInputProps('newPassword')}
        />
        <PasswordField
          label={UI_TEXTS.auth.confirmPassword}
          autoComplete="new-password"
          required
          {...form.getInputProps('confirmPassword')}
        />
        <Button type="submit" loading={mutation.isPending} style={{ alignSelf: 'flex-start' }}>
          {texts.changePassword}
        </Button>
      </Stack>
    </form>
  );
}

function EmailSection() {
  const { user } = useAuth();
  const resend = useMutation({
    mutationFn: resendVerification,
    onSuccess: () =>
      notifications.show({
        color: 'ultramarine',
        message: UI_TEXTS.verificationSent,
      }),
  });
  if (!user) return null;
  const verified = Boolean(user.emailVerifiedAt);

  return (
    <Section title={texts.emailTitle}>
      <Group gap="xs">
        <Text fw={600}>{user.email}</Text>
        <Badge size="sm" tt="none" className={verified ? badges.approved : badges.pending}>
          {verified ? texts.emailVerified : texts.emailNotVerifiedBadge}
        </Badge>
      </Group>
      {!verified && (
        <Stack gap="xs" align="flex-start">
          <Text size="sm" c="dimmed">
            {texts.emailNotVerified}
          </Text>
          <Button
            variant="default"
            size="xs"
            loading={resend.isPending}
            onClick={() => resend.mutate()}
          >
            {UI_TEXTS.resendVerification}
          </Button>
        </Stack>
      )}
    </Section>
  );
}

export function ProfilePage() {
  return (
    <Stack gap="lg" maw={760}>
      <Section title={texts.nameTitle}>
        <NameForm />
      </Section>
      <EmailSection />
      <Section title={texts.passwordTitle}>
        <PasswordForm />
      </Section>
    </Stack>
  );
}
