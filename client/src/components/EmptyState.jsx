import { Paper, Stack, Text, Title } from '@mantine/core';

export function EmptyState({ title, text, action }) {
  return (
    <Paper withBorder p="xl">
      <Stack align="flex-start" gap="xs">
        <Title order={3}>{title}</Title>
        {text && <Text c="dimmed">{text}</Text>}
        {action}
      </Stack>
    </Paper>
  );
}
