import { UI_TEXTS } from '@app/shared';
import { Paper, Stack, Text, Title } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';

const CARD_WIDTH = 440;

export function AuthCard({ title, text, children }) {
  useDocumentTitle(`${title}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`);
  return (
    <Paper
      withBorder
      p={{ base: 'lg', sm: 'xl' }}
      maw={CARD_WIDTH}
      mx="auto"
      my={{ base: 0, sm: 'xl' }}
    >
      <Stack gap="md">
        <Stack gap={6}>
          <Title order={1} fz={30} fw={800}>
            {title}
          </Title>
          {text && <Text c="dimmed">{text}</Text>}
        </Stack>
        {children}
      </Stack>
    </Paper>
  );
}
