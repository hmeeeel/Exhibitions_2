import { UI_TEXTS } from '@app/shared';
import { Center, Text } from '@mantine/core';

export function LoadingState({ fullScreen = false }) {
  return (
    <Center mih={fullScreen ? '100dvh' : 240} role="status">
      <Text size="sm" c="dimmed">
        {UI_TEXTS.loading}
      </Text>
    </Center>
  );
}
