import { addDays, CATALOG_PERIODS, CATALOG_SORTS, today, UI_TEXTS } from '@app/shared';
import { Button, Paper, Select, SimpleGrid, TextInput } from '@mantine/core';
import { useState } from 'react';
import { FilterCheckbox } from '../../components/FilterCheckbox';
import { SearchForm } from '../../components/SearchForm';
import classes from './CatalogFilters.module.css';

const { catalog: texts } = UI_TEXTS;

const ALL = 'all';

const PRESET_KEYS = Object.keys(CATALOG_PERIODS);

const PERIOD_OPTIONS = [
  { value: 'any', label: texts.periods.any },
  ...PRESET_KEYS.map((key) => ({ value: key, label: texts.periods[key] })),
  { value: 'custom', label: texts.periods.custom },
];

const SORT_OPTIONS = CATALOG_SORTS.map((option) => ({
  value: `${option.sort}:${option.order}`,
  label: option.label,
}));

/** Какой пункт «Период» соответствует датам в адресе: готовый период, свои даты или «любые». */
function detectPeriod(params) {
  if (!params.dateFrom && !params.dateTo) return 'any';
  const start = today();
  const preset = PRESET_KEYS.find(
    (key) => params.dateFrom === start && params.dateTo === addDays(start, CATALOG_PERIODS[key]),
  );
  return preset ?? 'custom';
}

export function CatalogFilters({ params, categories, cities, onChange, onReset }) {
  // «Выбрать даты» выбрано, но даты ещё не введены - поля дат всё равно нужно показать.
  const [customMode, setCustomMode] = useState(false);
  const period = customMode ? 'custom' : detectPeriod(params);

  function handlePeriod(value) {
    if (value === 'custom') {
      setCustomMode(true);
      return;
    }
    setCustomMode(false);
    const preset = PRESET_KEYS.find((key) => key === value);
    if (!preset) {
      onChange({ dateFrom: null, dateTo: null });
      return;
    }
    const start = today();
    onChange({
      dateFrom: start,
      dateTo: addDays(start, CATALOG_PERIODS[preset]),
    });
  }

  function handleSort(value) {
    const option = CATALOG_SORTS.find((item) => `${item.sort}:${item.order}` === value);
    if (option) onChange({ sort: option.sort, order: option.order });
  }

  function handleReset() {
    setCustomMode(false);
    onReset();
  }

  return (
    <Paper withBorder p={{ base: 'sm', sm: 'md' }}>
      <SearchForm
        value={params.q ?? ''}
        placeholder={texts.searchPlaceholder}
        label={texts.searchLabel}
        onSearch={(q) => onChange({ q })}
      />

      <div className={classes.filters}>
        <Select
          aria-label={texts.cityLabel}
          data={[
            { value: ALL, label: texts.allCities },
            ...cities.map((city) => ({
              value: String(city.id),
              label: city.name,
            })),
          ]}
          value={params.cityId ? String(params.cityId) : ALL}
          onChange={(value) => onChange({ cityId: value && value !== ALL ? Number(value) : null })}
          searchable
          allowDeselect={false}
          nothingFoundMessage={texts.empty}
        />
        <Select
          aria-label={texts.categoryLabel}
          data={[
            { value: ALL, label: texts.allCategories },
            ...categories.map((category) => ({
              value: String(category.id),
              label: category.name,
            })),
          ]}
          value={params.categoryId ? String(params.categoryId) : ALL}
          onChange={(value) =>
            onChange({
              categoryId: value && value !== ALL ? Number(value) : null,
            })
          }
          allowDeselect={false}
        />
        <Select
          aria-label={texts.periodLabel}
          data={PERIOD_OPTIONS}
          value={period}
          onChange={handlePeriod}
          allowDeselect={false}
        />
        <FilterCheckbox
          label={texts.includePast}
          checked={params.includePast}
          onChange={(event) => onChange({ includePast: event.currentTarget.checked })}
        />
        <Select
          aria-label={texts.sortLabel}
          data={SORT_OPTIONS}
          value={`${params.sort}:${params.order}`}
          onChange={handleSort}
          allowDeselect={false}
        />
        <Button variant="default" onClick={handleReset}>
          {texts.reset}
        </Button>
      </div>

      {period === 'custom' && (
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="xs" mt="xs" maw={480}>
          {/* Встроенный выбор даты браузера: доступен с клавиатуры, значение сразу 'YYYY-MM-DD'. */}
          <TextInput
            type="date"
            label={texts.dateFrom}
            value={params.dateFrom ?? ''}
            onChange={(event) => onChange({ dateFrom: event.currentTarget.value })}
          />
          <TextInput
            type="date"
            label={texts.dateTo}
            value={params.dateTo ?? ''}
            min={params.dateFrom}
            onChange={(event) => onChange({ dateTo: event.currentTarget.value })}
          />
        </SimpleGrid>
      )}
    </Paper>
  );
}
