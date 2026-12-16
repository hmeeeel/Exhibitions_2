import { buildPath, MAP_STYLES, PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Anchor, Stack } from '@mantine/core';
import { useDocumentTitle } from '@mantine/hooks';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router';
import { fetchExhibition } from '../api/exhibitions';
import { queryKeys } from '../api/queryKeys';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { PageTitle } from '../components/PageTitle';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { CatalogMap } from '../features/map/CatalogMap';
import { useIdParam } from '../utils/useIdParam';

const { exhibition: texts } = UI_TEXTS;

export function ExhibitionMapPage() {
  const id = useIdParam() ?? 0;
  const query = useQuery({
    queryKey: queryKeys.exhibitions.detail(id),
    queryFn: () => fetchExhibition(id),
  });
  const [selectedId, setSelectedId] = useState(id);
  useDocumentTitle(
    query.data
      ? `${texts.mapTitle(query.data.title)}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`
      : UI_TEXTS.appName,
  );

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const exhibition = query.data;
  const backLink = (
    <Anchor
      component={Link}
      to={buildPath(PAGE_ROUTES.EXHIBITION, { id: exhibition.id })}
      size="sm"
      fw={600}
    >
      {texts.backToExhibition}
    </Anchor>
  );

  // Точка не указана - показывать на карте нечего.
  if (exhibition.lat === null || exhibition.lng === null) {
    return (
      <Stack gap="md">
        {backLink}
        <EmptyState title={UI_TEXTS.mapUnavailable} />
      </Stack>
    );
  }

  const marker = {
    id: exhibition.id,
    title: exhibition.title,
    cityName: exhibition.cityName,
    startDate: exhibition.startDate,
    endDate: exhibition.endDate,
    imageUrl: exhibition.imageUrl,
    lat: exhibition.lat,
    lng: exhibition.lng,
  };

  return (
    <Stack gap="md">
      {backLink}
      <PageTitle title={texts.mapTitle(exhibition.title)} />
      <CatalogMap
        items={[marker]}
        truncated={false}
        center={{ lat: marker.lat, lng: marker.lng }}
        height={MAP_STYLES.height.catalogWide}
        selectedId={selectedId}
        onSelect={setSelectedId}
      />
    </Stack>
  );
}
