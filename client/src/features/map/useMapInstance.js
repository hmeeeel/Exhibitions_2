import { useEffect, useRef, useState } from 'react';
import { useYandexMaps } from './useYandexMaps';

/**
 * Экземпляр YMap в контейнере containerRef.
 * Effect - синхронизация с внешней системой (картой); функция очистки уничтожает карту,
 * поэтому двойной запуск в StrictMode создаёт карту заново, а не две карты сразу.
 */
export function useMapInstance(containerRef, options) {
  const { ymaps, status } = useYandexMaps();
  const [map, setMap] = useState(null);
  // Начальные настройки нужны только при создании карты. Ref - чтобы новый объект options
  // при каждой отрисовке не пересоздавал карту.
  const initialOptions = useRef(options);

  useEffect(() => {
    const container = containerRef.current;
    if (!ymaps || !container) return;

    const { location, behaviors } = initialOptions.current;
    // Условия использования Яндекс Карт: логотип, копирайты и ссылку на условия нельзя скрывать
    // и перекрывать. Положение задано явно - свои элементы поверх карты ставим в левый верхний угол.
    const props = { location, copyrightsPosition: 'bottom right' };
    const instance = new ymaps.YMap(container, { ...props, ...(behaviors ? { behaviors } : {}) }, [
      // Слой схемы (сама карта) и слой для своих объектов: меток и контуров.
      new ymaps.YMapDefaultSchemeLayer({}),
      new ymaps.YMapDefaultFeaturesLayer({}),
    ]);
    setMap(instance);

    return () => {
      instance.destroy();
      setMap(null);
    };
  }, [ymaps, containerRef]);

  return { map, ymaps, status };
}
