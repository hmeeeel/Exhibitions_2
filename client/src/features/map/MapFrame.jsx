// Рамка карты: контейнер нужной высоты, индикатор загрузки и сообщение «Карта недоступна».
// Общая для всех карт, чтобы эти состояния не повторялись в каждом компоненте.
import { UI_TEXTS } from '@app/shared';
import { Alert, Box, LoadingOverlay, Text } from '@mantine/core';

export function MapFrame({ status, containerRef, height, children }) {
  // При ошибке загрузки карта не нужна, остальная страница продолжает работать.
  if (status === 'error') {
    return (
      <Alert color="gray" variant="light" title={UI_TEXTS.mapUnavailable}>
        {UI_TEXTS.mapUnavailableText}
      </Alert>
    );
  }
  return (
    <Box pos="relative" h={height} bdrs="lg" style={{ overflow: 'hidden' }}>
      {/* Неподвижный текст вместо вращающегося индикатора: анимаций в интерфейсе нет. */}
      <LoadingOverlay
        visible={status === 'loading'}
        loaderProps={{
          children: (
            <Text size="sm" c="dimmed">
              {UI_TEXTS.loading}
            </Text>
          ),
        }}
      />
      {/* В этот элемент Яндекс Карты встраивают саму карту. */}
      <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
      {children}
    </Box>
  );
}
