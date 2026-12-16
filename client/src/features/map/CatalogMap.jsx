// Карта каталога - контур страны или выбранного города, метки выставок
// и всплывающая карточка выбранной метки.
//
// Правила Яндекс Карт: логотип, копирайты и ссылку на условия (правый нижний угол) не перекрываем;
// в левом нижнем - кнопка «Открыть в Яндекс Картах». Поэтому свои элементы - только сверху:
// всплывающая карточка слева, кнопки масштаба справа.
import { buildPath, COUNTRY, MAP_STYLES, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useEffectEvent, useRef } from 'react';
import { Link } from 'react-router';
import { fetchCity } from '../../api/dictionaries';
import { queryKeys } from '../../api/queryKeys';
import { ExhibitionCover } from '../../components/ExhibitionCover';
import { formatDateRangeShort } from '../../utils/format';
import countryGeoJson from './country.geo.json';
import { MapFrame } from './MapFrame';
import {
  boundaryBounds,
  createMarkerElement,
  setMarkerActive,
  territoryStyle,
  toFeatureGeometry,
  toLngLat,
} from './mapUtils';
import { useMapInstance } from './useMapInstance';

// Контур страны - статический файл, созданный скриптом fetch:boundaries
const countryBoundary = countryGeoJson;

const COUNTRY_LOCATION = {
  center: COUNTRY.mapCenter,
  zoom: COUNTRY.mapZoom,
};

// Соотношение сторон обложки во всплывающей карточке.
const POPUP_COVER_RATIO = 2.2;

const { popup } = MAP_STYLES;

/** Что показать на карте: контур и положение - страны или выбранного города. */
function territoryFor(city) {
  if (!city) {
    return {
      boundary: countryBoundary,
      location: COUNTRY_LOCATION,
      style: territoryStyle(MAP_STYLES.countryBoundary),
    };
  }
  return {
    boundary: city.boundary,
    // Контура нет (не найден в OpenStreetMap) - центрируем по координатам города.
    location: city.boundary
      ? { bounds: boundaryBounds(city.boundary) }
      : { center: toLngLat(city.lat, city.lng), zoom: MAP_STYLES.cityZoom },
    style: territoryStyle(MAP_STYLES.cityBoundary),
  };
}

export function CatalogMap({
  items,
  truncated,
  cityId,
  center,
  height,
  hoveredId = null,
  onHover,
  selectedId,
  onSelect,
}) {
  const containerRef = useRef(null);
  const { map, ymaps, status } = useMapInstance(containerRef, {
    location: COUNTRY_LOCATION,
  });
  // Метки по id выставки (разметка и объект карты) - для подсветки без пересоздания меток.
  const markerElements = useRef(new Map());

  const { data: city } = useQuery({
    queryKey: queryKeys.city(cityId ?? 0),
    queryFn: () => fetchCity(cityId ?? 0),
    enabled: cityId !== undefined && !center,
  });
  // Объект center новый при каждой отрисовке - в зависимости Effect идут сами числа.
  const centerLat = center?.lat;
  const centerLng = center?.lng;

  // ----- Слой территории: контур страны или выбранного города -----
  useEffect(() => {
    if (!map || !ymaps) return;
    // Карта одной выставки: центр - её координаты, контур города не нужен.
    if (centerLat !== undefined && centerLng !== undefined) {
      map.update({
        location: {
          center: toLngLat(centerLat, centerLng),
          zoom: MAP_STYLES.pointZoom,
        },
      });
      return;
    }
    // Город выбран, но ещё загружается - оставляем карту как есть.
    if (cityId !== undefined && !city) return;

    const { boundary, location, style } = territoryFor(city);

    // Без duration: по дизайн-системе карта переходит к городу сразу, без анимации.
    map.update({ location });
    if (!boundary) return;
    const feature = new ymaps.YMapFeature({
      geometry: toFeatureGeometry(boundary),
      style,
    });
    map.addChild(feature);
    return () => {
      map.removeChild(feature);
    };
  }, [map, ymaps, cityId, city, centerLat, centerLng]);

  // Обработчики событий меток: всегда «свежие» props без пересоздания меток (React 19.2).
  const handleHover = useEffectEvent((id) => onHover?.(id));
  const handleSelect = useEffectEvent((id) => onSelect(id));
  // Подсвечена ли метка - читает текущие hoveredId и selectedId (для только что созданных меток).
  const isActive = useEffectEvent((id) => id === hoveredId || id === selectedId);

  // ----- Метки выставок -----
  useEffect(() => {
    if (!map || !ymaps) return;
    const elements = markerElements.current;
    const markers = items.map((item) => {
      // Метка - настоящая кнопка: доступна с клавиатуры (Tab, Enter) и подписана названием.
      const element = createMarkerElement(item.title);
      element.addEventListener('click', () => handleSelect(item.id));
      element.addEventListener('mouseenter', () => handleHover(item.id));
      element.addEventListener('mouseleave', () => handleHover(null));
      element.addEventListener('focus', () => handleHover(item.id));
      element.addEventListener('blur', () => handleHover(null));
      const marker = new ymaps.YMapMarker({ coordinates: toLngLat(item.lat, item.lng) }, element);
      setMarkerActive(element, marker, isActive(item.id));
      elements.set(item.id, { element, marker });
      return marker;
    });
    for (const marker of markers) map.addChild(marker);

    return () => {
      for (const marker of markers) map.removeChild(marker);
      elements.clear();
    };
  }, [map, ymaps, items]);

  // ----- Подсветка выбранной метки (без пересоздания меток) -----
  useEffect(() => {
    for (const [id, { element, marker }] of markerElements.current) {
      setMarkerActive(element, marker, id === hoveredId || id === selectedId);
    }
  }, [hoveredId, selectedId]);

  /** Кнопки «+» и «-»: масштаб меняется сразу, без плавного перехода (анимаций нет). */
  function zoomBy(step) {
    if (!map) return;
    const { min, max } = map.zoomRange;
    const zoom = Math.min(max, Math.max(min, map.zoom + step));
    const [lng, lat] = map.center;
    map.update({ location: { center: [lng, lat], zoom } });
  }

  // Карточка выбранной метки. Если после смены фильтров выставки нет среди меток - карточки нет.
  const selected = items.find((item) => item.id === selectedId);

  return (
    <Stack gap={4}>
      <MapFrame status={status} containerRef={containerRef} height={height}>
        {status === 'ready' && (
          <Stack gap={4} pos="absolute" top={popup.offset} right={popup.offset}>
            <Button
              variant="default"
              size="compact-md"
              w={36}
              aria-label={UI_TEXTS.zoomInLabel}
              onClick={() => zoomBy(1)}
            >
              {UI_TEXTS.zoomIn}
            </Button>
            <Button
              variant="default"
              size="compact-md"
              w={36}
              aria-label={UI_TEXTS.zoomOutLabel}
              onClick={() => zoomBy(-1)}
            >
              {UI_TEXTS.zoomOut}
            </Button>
          </Stack>
        )}
        {selected && (
          <Paper
            shadow="md"
            p="xs"
            withBorder
            pos="absolute"
            left={popup.offset}
            top={popup.offset}
            w={popup.width}
            // Справа остаётся место для кнопок масштаба.
            maw={`calc(100% - ${3 * popup.offset + popup.zoomColumn}px)`}
            role="dialog"
            aria-label={selected.title}
          >
            <ExhibitionCover
              id={selected.id}
              imageUrl={selected.imageUrl}
              alt={selected.title}
              ratio={POPUP_COVER_RATIO}
              radius="sm"
            />
            <Text fw={700} lh={1.25} mt="xs" lineClamp={2}>
              {selected.title}
            </Text>
            <Text size="sm" mt={2}>
              {selected.cityName}
            </Text>
            <Text size="sm" c="dimmed">
              {formatDateRangeShort(selected.startDate, selected.endDate)}
            </Text>
            <Group justify="space-between" mt="xs" gap="xs">
              <Anchor
                component={Link}
                to={buildPath(PAGE_ROUTES.EXHIBITION, { id: selected.id })}
                size="sm"
                fw={700}
              >
                {UI_TEXTS.more}
              </Anchor>
              {/* Словом, а не крестиком: иконок в интерфейсе нет. */}
              <Button
                size="compact-sm"
                variant="default"
                aria-label={UI_TEXTS.closeCard}
                onClick={() => onSelect(null)}
              >
                {UI_TEXTS.close}
              </Button>
            </Group>
          </Paper>
        )}
      </MapFrame>
      {/* Подпись обязательна по лицензии ODbL: контуры взяты из OpenStreetMap. */}
      <Group justify="space-between" gap="xs">
        <Text size="xs" c="dimmed">
          {UI_TEXTS.osmAttribution}
        </Text>
        {truncated && (
          <Text size="xs" c="dimmed">
            {UI_TEXTS.mapTruncated}
          </Text>
        )}
      </Group>
    </Stack>
  );
}
