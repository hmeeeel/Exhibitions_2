import { YMAPS_LANG, YMAPS_SCRIPT_URL } from '@app/shared';
import { useEffect, useState } from 'react';
import { config } from '../../config';

let loadPromise = null;
let loadedApi = null;

function loadYandexMaps() {
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve, reject) => {
    if (!config.ymapsApiKey) {
      reject(new Error('Не задан VITE_YMAPS_API_KEY в client/.env'));
      return;
    }
    const url = new URL(YMAPS_SCRIPT_URL);
    url.searchParams.set('apikey', config.ymapsApiKey);
    url.searchParams.set('lang', YMAPS_LANG);

    const script = document.createElement('script');
    script.src = url.toString();
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Не удалось загрузить скрипт Яндекс Карт'));
    document.head.append(script);
  })
    // ymaps3.ready - промис готовности API после загрузки скрипта.
    .then(() => ymaps3.ready)
    .then(() => {
      loadedApi = ymaps3;
      return ymaps3;
    });
  return loadPromise;
}

/**
 * API Яндекс Карт и состояние загрузки. При ошибке (нет ключа, нет сети, ключ отклонён)
 * status = 'error': компонент карты показывает «Карта недоступна», остальная страница работает.
 * Повторная попытка загрузки - после перезагрузки страницы.
 */
export function useYandexMaps() {
  const [state, setState] = useState(() =>
    loadedApi ? { ymaps: loadedApi, status: 'ready' } : { ymaps: null, status: 'loading' },
  );

  // Подписка на внешний ресурс (скрипт) - допустимый случай Effect. Флаг cancelled не даёт
  // обновить состояние компонента, который уже убран со страницы.
  useEffect(() => {
    if (loadedApi) return;
    let cancelled = false;
    loadYandexMaps().then(
      (api) => {
        if (!cancelled) setState({ ymaps: api, status: 'ready' });
      },
      () => {
        // Причина (нет ключа, нет сети, ключ отклонён) видна в консоли браузера и вкладке «Сеть».
        if (!cancelled) setState({ ymaps: null, status: 'error' });
      },
    );
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
