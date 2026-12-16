import { CATALOG_VIEW, MAP_STYLES, PLURALS, UI_TEXTS } from '@app/shared';
import { Button, Group, Pagination, SegmentedControl, Stack, Text } from '@mantine/core';
import { useDocumentTitle, useMediaQuery } from '@mantine/hooks';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchCategories, fetchCities } from '../api/dictionaries';
import { fetchCatalog, fetchMapMarkers } from '../api/exhibitions';
import { queryKeys } from '../api/queryKeys';
import { EmptyState } from '../components/EmptyState';
import { LoadingState } from '../components/LoadingState';
import { CatalogFilters } from '../features/catalog/CatalogFilters';
import { ExhibitionListCard } from '../features/catalog/ExhibitionListCard';
import { toMapQuery, useCatalogParams } from '../features/catalog/useCatalogParams';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { SaveButton } from '../features/exhibition/SaveButton';
import { CatalogMap } from '../features/map/CatalogMap';
import { pluralize } from '../utils/format';
import classes from './CatalogPage.module.css';

const { catalog: texts } = UI_TEXTS;

const WIDE_QUERY = '(min-width: 75em)';

export function CatalogPage() {
  useDocumentTitle(`${UI_TEXTS.pages.catalog.title}${UI_TEXTS.titleSeparator}${UI_TEXTS.appName}`);
  const { params, view, setParams, resetParams } = useCatalogParams();
  const isWide = useMediaQuery(WIDE_QUERY, false, {
    getInitialValueInEffect: false,
  });

  const [hoveredId, setHoveredId] = useState(null);
  const [selectedId, setSelectedId] = useState(null);

  const listQuery = useQuery({
    queryKey: queryKeys.exhibitions.list(params),
    queryFn: () => fetchCatalog(params),
    placeholderData: keepPreviousData,
  });
  const mapQuery = toMapQuery(params);
  const markersQuery = useQuery({
    queryKey: queryKeys.exhibitions.map(mapQuery),
    queryFn: () => fetchMapMarkers(mapQuery),
    placeholderData: keepPreviousData,
  });
  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
  });
  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.cities(true),
    queryFn: () => fetchCities(true),
  });

  const page = listQuery.data;
  const markers = markersQuery.data;
  const pageCount = page ? Math.ceil(page.total / page.limit) : 0;
  const showList = isWide || view === CATALOG_VIEW.LIST;
  const showMap = isWide || view === CATALOG_VIEW.MAP;

  function handlePageChange(nextPage) {
    setParams({ page: nextPage });
    window.scrollTo({ top: 0 });
  }

  function renderList() {
    if (listQuery.isPending) return <LoadingState />;
    if (listQuery.isError) {
      return <ApiErrorView error={listQuery.error} onRetry={() => listQuery.refetch()} />;
    }
    if (listQuery.data.items.length === 0) {
      return (
        <EmptyState
          title={texts.empty}
          text={texts.emptyText}
          action={
            <Button variant="default" onClick={resetParams}>
              {UI_TEXTS.catalog.reset}
            </Button>
          }
        />
      );
    }
    return (
      <Stack gap="sm">
        {listQuery.data.items.map((exhibition) => (
          <ExhibitionListCard
            key={exhibition.id}
            exhibition={exhibition}
            active={exhibition.id === hoveredId || exhibition.id === selectedId}
            onHover={setHoveredId}
            action={
              <SaveButton exhibitionId={exhibition.id} isSaved={exhibition.isSaved} size="xs" />
            }
          />
        ))}
        {pageCount > 1 && (
          <Pagination
            total={pageCount}
            value={params.page}
            onChange={handlePageChange}
            mt="sm"
            aria-label={UI_TEXTS.pagination}
          />
        )}
      </Stack>
    );
  }

  const map = (
    <CatalogMap
      items={markers?.items ?? []}
      truncated={markers?.truncated ?? false}
      cityId={params.cityId}
      height={isWide ? MAP_STYLES.height.catalogWide : MAP_STYLES.height.catalog}
      hoveredId={hoveredId}
      onHover={setHoveredId}
      selectedId={selectedId}
      onSelect={setSelectedId}
    />
  );

  return (
    <Stack gap="md">
      <h1 className={classes.visuallyHidden}>{UI_TEXTS.pages.catalog.title}</h1>
      <CatalogFilters
        params={params}
        categories={categories}
        cities={cities}
        onChange={setParams}
        onReset={resetParams}
      />

      <Group justify="space-between" gap="xs">
        {/* aria-live: программа чтения с экрана сообщит новое число найденных выставок. */}
        <Text size="sm" aria-live="polite">
          {page && (
            <>
              <b>
                {page.total} {pluralize(page.total, PLURALS.exhibitions)}
              </b>
              {markers && `${UI_TEXTS.dot}${texts.onMap(markers.items.length)}`}
            </>
          )}
        </Text>
        {!isWide && (
          <SegmentedControl
            aria-label={texts.viewLabel}
            value={view}
            onChange={(value) => setParams({ view: value })}
            data={[
              { value: CATALOG_VIEW.LIST, label: texts.viewList },
              { value: CATALOG_VIEW.MAP, label: texts.viewMap },
            ]}
          />
        )}
      </Group>

      {isWide ? (
        <div className={classes.wide}>
          <div>{renderList()}</div>
          <div className={classes.stickyMap}>{map}</div>
        </div>
      ) : (
        <>
          {showList && renderList()}
          {showMap && map}
        </>
      )}
    </Stack>
  );
}
