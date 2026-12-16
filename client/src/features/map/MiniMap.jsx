import { MAP_STYLES } from '@app/shared';
import { useEffect, useRef } from 'react';
import { MapFrame } from './MapFrame';
import { createMarkerElement, toLngLat } from './mapUtils';
import { useMapInstance } from './useMapInstance';

export function MiniMap({ lat, lng, label }) {
  const containerRef = useRef(null);
  const { map, ymaps, status } = useMapInstance(containerRef, {
    location: { center: toLngLat(lat, lng), zoom: MAP_STYLES.pointZoom },
    behaviors: [], // без перетаскивания и масштабирования
  });

  useEffect(() => {
    if (!map || !ymaps) return;
    map.update({
      location: { center: toLngLat(lat, lng), zoom: MAP_STYLES.pointZoom },
    });
    const element = createMarkerElement(label);
    element.tabIndex = -1; // метка здесь ничего не делает - не нужна при переходе по Tab
    const marker = new ymaps.YMapMarker({ coordinates: toLngLat(lat, lng) }, element);
    map.addChild(marker);
    return () => {
      map.removeChild(marker);
    };
  }, [map, ymaps, lat, lng, label]);

  return <MapFrame status={status} containerRef={containerRef} height={MAP_STYLES.height.mini} />;
}
