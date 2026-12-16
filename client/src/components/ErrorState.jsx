import { UI_TEXTS } from '@app/shared';
import { Button, Stack, Text, Title } from '@mantine/core';

export function ErrorState({ title, message, onRetry }) {
  return (
    <Stack align="flex-start" gap="sm" py="xl" role="alert">
      <Title order={3}>{title}</Title>
      <Text c="dimmed">{message}</Text>
      {onRetry && (
        <Button variant="default" onClick={onRetry}>
          {UI_TEXTS.retry}
        </Button>
      )}
    </Stack>
  );
}
