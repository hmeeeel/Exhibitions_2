import { FIELD_RULES, UI_TEXTS } from '@app/shared';
import { Button, Group, TextInput } from '@mantine/core';

export function SearchForm({ value, placeholder, label, onSearch, maw }) {
  function handleSubmit(event) {
    event.preventDefault();
    const entered = new FormData(event.currentTarget).get('q');
    onSearch(typeof entered === 'string' ? entered.trim() : '');
  }

  return (
    <search>
      <form onSubmit={handleSubmit} key={value}>
        <Group gap="xs" wrap="nowrap" maw={maw}>
          <TextInput
            name="q"
            defaultValue={value}
            placeholder={placeholder}
            aria-label={label}
            maxLength={FIELD_RULES.searchQuery.max}
            flex={1}
          />
          <Button type="submit">{UI_TEXTS.catalog.find}</Button>
        </Group>
      </form>
    </search>
  );
}
