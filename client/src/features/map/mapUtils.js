// Помощники для карт: перевод GeoJSON в формат Яндекс Карт, границы контура, разметка метки.
import { MAP_STYLES } from '@app/shared';

/** Точка выставки - [долгота, широта] (порядок, который требуют Яндекс Карты). */
export function toLngLat(lat, lng) {
  return [lng, lat];
}

/**
 * GeoJSON-контур - геометрия YMapFeature. Форматы совпадают
 * (Polygon / MultiPolygon, точки [lng, lat]), поэтому данные передаются без изменений.
 */
export function toFeatureGeometry(boundary) {
  return boundary;
}

/** Все точки контура одним списком (для расчёта границ). */
function boundaryPoints(boundary) {
  if (boundary.type === 'Polygon') return boundary.coordinates.flat();
  return boundary.coordinates.flat(2);
}

/**
 * Прямоугольник, в который вписан контур: [[запад, север], [восток, юг]].
 * Карта показывает этот прямоугольник целиком (location: { bounds }).
 */
export function boundaryBounds(boundary) {
  let west = Number.POSITIVE_INFINITY;
  let east = Number.NEGATIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  let north = Number.NEGATIVE_INFINITY;
  for (const [lng = 0, lat = 0] of boundaryPoints(boundary)) {
    west = Math.min(west, lng);
    east = Math.max(east, lng);
    south = Math.min(south, lat);
    north = Math.max(north, lat);
  }
  return [
    [west, north],
    [east, south],
  ];
}

/** Стиль контура из MAP_STYLES (страна - графит, город - ультрамарин). */
export function territoryStyle(style) {
  return {
    stroke: [{ color: style.stroke, width: style.strokeWidth }],
    fill: style.fill,
  };
}

const PIN_PATH = 'M0 21.21L-10.61 10.61A15 15 0 1 1 10.61 10.61Z';
const PIN_RADIUS = 15;
const PIN_TIP_Y = 21.21;
const SVG_NS = 'http://www.w3.org/2000/svg';

export function createMarkerElement(label) {
  const { width, color, borderColor, borderWidth, shadowColor } = MAP_STYLES.marker;
  const half = borderWidth / 2;
  const left = -PIN_RADIUS - half;
  const top = -PIN_RADIUS - half;
  const viewWidth = 2 * (PIN_RADIUS + half);
  const viewHeight = PIN_TIP_Y + half - top;

  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  button.title = label;
  Object.assign(button.style, {
    display: 'block',
    width: `${width}px`,
    padding: '0',
    border: '0',
    background: 'none',
    cursor: 'pointer',
    transform: 'translate(-50%, -100%)',
    filter: `drop-shadow(0 3px 4px ${shadowColor})`,
  });

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', `${left} ${top} ${viewWidth} ${viewHeight}`);
  svg.setAttribute('aria-hidden', 'true');
  Object.assign(svg.style, {
    display: 'block',
    width: '100%',
    height: 'auto',
    overflow: 'visible',
  });

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', PIN_PATH);
  path.setAttribute('fill', color);
  path.setAttribute('stroke', borderColor);
  path.setAttribute('stroke-width', String(borderWidth));
  path.setAttribute('stroke-linejoin', 'round');

  svg.append(path);
  button.append(svg);
  return button;
}

export function setMarkerActive(element, marker, active) {
  const { color, activeColor, activeZIndex } = MAP_STYLES.marker;
  element.querySelector('path')?.setAttribute('fill', active ? activeColor : color);
  marker.update({ zIndex: active ? activeZIndex : 0 });
}
