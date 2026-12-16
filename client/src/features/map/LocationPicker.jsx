// Выбор точки на карте для формы выставки: клик ставит метку, кнопка «Убрать точку» её снимает.
// Координаты необязательны (null - «не указано»), поэтому точку можно и не ставить.
import { COUNTRY, MAP_STYLES, UI_TEXTS } from '@app/shared';
import { Button, Group, Stack, Text } from '@mantine/core';
import { useEffect, useEffectEvent, useRef } from 'react';
import { MapFrame } from './MapFrame';
import { createMarkerElement, toLngLat } from './mapUtils';
import { useMapInstance } from './useMapInstance';

/** Округление: шесть знаков после запятой - точность около 10 см, больше не нужно. */
function roundCoordinate(value) {
  return Number(value.toFixed(MAP_STYLES.coordinateDecimals));
}

function toPoint([lng, lat]) {
  return { lat: roundCoordinate(lat), lng: roundCoordinate(lng) };
}

export function LocationPicker({ value, onChange }) {
  const containerRef = useRef(null);
  const { map, ymaps, status } = useMapInstance(containerRef, {
    // Точка уже есть (редактирование) - начинаем с неё, иначе показываем всю страну.
    location: value
      ? { center: toLngLat(value.lat, value.lng), zoom: MAP_STYLES.pointZoom }
      : { center: COUNTRY.mapCenter, zoom: COUNTRY.mapZoom },
  });

  const handleMapClick = useEffectEvent((coordinates) => onChange(toPoint(coordinates)));

  // Слушатель кликов по карте.
  useEffect(() => {
    if (!map || !ymaps) return;
    const listener = new ymaps.YMapListener({
      layer: 'any',
      onClick: (_object, event) => handleMapClick(event.coordinates),
    });
    map.addChild(listener);
    return () => {
      map.removeChild(listener);
    };
  }, [map, ymaps]);

  // Метка выбранной точки.
  const lat = value?.lat;
  const lng = value?.lng;
  useEffect(() => {
    if (!map || !ymaps || lat === undefined || lng === undefined) return;
    const element = createMarkerElement(UI_TEXTS.pickPointHint);
    element.tabIndex = -1;
    const marker = new ymaps.YMapMarker({ coordinates: toLngLat(lat, lng) }, element);
    map.addChild(marker);
    return () => {
      map.removeChild(marker);
    };
  }, [map, ymaps, lat, lng]);

  return (
    <Stack gap="xs">
      <MapFrame status={status} containerRef={containerRef} height={MAP_STYLES.height.picker} />
      <Group justify="space-between" gap="xs">
        <Text size="xs" c="dimmed">
          {value ? `${value.lat}, ${value.lng}` : UI_TEXTS.pickPointHint}
        </Text>
        <Button variant="subtle" size="xs" disabled={!value} onClick={() => onChange(null)}>
          {UI_TEXTS.clearPoint}
        </Button>
      </Group>
    </Stack>
  );
}
