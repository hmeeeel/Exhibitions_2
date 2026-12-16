import { UI_TEXTS } from '@app/shared';
import { Group, Stack, Text, Title } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';

export function PageTitle({ title, subtitle, action }) {
  useDocumentTitle(`${title}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`);
  return (
    <Group justify="space-between" align="flex-end" gap="md" mb="lg">
      <Stack gap={6}>
        <Title order={1} fz={{ base: 30, sm: 44 }} lh={1.05} fw={800}>
          {title}
        </Title>
        {subtitle && (
          <Text c="dimmed" size="sm">
            {subtitle}
          </Text>
        )}
      </Stack>
      {action}
    </Group>
  );
}
