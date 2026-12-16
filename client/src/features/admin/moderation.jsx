import { BRAND_COLORS, rejectSubmissionSchema, UI_TEXTS } from '@app/shared';
import { Button, Group, Paper, Stack, Text, TextInput, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { approveSubmission, rejectSubmission } from '../../api/admin';
import { queryKeys } from '../../api/queryKeys';
import { schemaErrors, showFormError } from '../../utils/formErrors';

const { admin: texts } = UI_TEXTS;

/**
 * Одобрение заявки: сервер публикует выставку и рассылает уведомления подписчикам.
 * После него обновляются сводка, список заявок и каталог (там появилась новая выставка).
 * Ошибки (например, 409 «заявка уже рассмотрена») показывает общий обработчик мутаций.
 */
export function useApproveSubmission(onApproved) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: approveSubmission,
    onSuccess: () => {
      notifications.show({ color: 'ultramarine', message: texts.approved });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.exhibitions.all,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.citiesAll });
      onApproved?.();
    },
  });
}

/** Форма отклонения с причиной (5–500 символов): причину увидит автор заявки. */
export function RejectForm({ submission, onDone, onCancel }) {
  const queryClient = useQueryClient();
  const form = useForm({
    initialValues: { reason: '' },
    validate: (values) => schemaErrors(rejectSubmissionSchema, values),
  });
  const mutation = useMutation({
    mutationFn: (reason) => rejectSubmission(submission.id, reason),
    onSuccess: () => {
      notifications.show({ color: 'ultramarine', message: texts.rejected });
      void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all });
      onDone();
    },
    onError: (error) => showFormError(form, error),
  });

  return (
    <Paper withBorder p="md" maw={560} component="section">
      <form
        onSubmit={form.onSubmit((values) =>
          mutation.mutate(rejectSubmissionSchema.parse(values).reason),
        )}
      >
        <Stack gap="sm">
          <Stack gap={2}>
            <Title order={3} fz={16}>
              {texts.rejectTitle(submission.title)}
            </Title>
            <Text size="sm" c="dimmed">
              {texts.rejectHint}
            </Text>
          </Stack>
          <TextInput label={texts.rejectReason} required {...form.getInputProps('reason')} />
          <Group gap="xs">
            <Button type="submit" color={BRAND_COLORS.danger} loading={mutation.isPending}>
              {texts.rejectSubmit}
            </Button>
            <Button variant="default" onClick={onCancel}>
              {UI_TEXTS.cancel}
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}
