import { UI_TEXTS } from '@app/shared';
import { Stack, Text, Title } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';

export function MessagePage({ title, text, action }) {
  useDocumentTitle(`${title}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`);
  return (
    <Stack align="flex-start" gap="md" py={{ base: 'xl', sm: 64 }} maw={560}>
      <Title order={1} fz={{ base: 28, sm: 40 }}>
        {title}
      </Title>
      <Text c="dimmed">{text}</Text>
      {action}
    </Stack>
  );
}
