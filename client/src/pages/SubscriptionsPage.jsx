import { createSubscriptionSchema, MAX_SUBSCRIPTIONS, UI_TEXTS } from '@app/shared';
import { Button, Group, Paper, Select, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import { useForm } from '@mantine/form';
import { notifications } from '@mantine/notifications';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchCategories, fetchCities } from '../api/dictionaries';
import { queryKeys } from '../api/queryKeys';
import { createSubscription, deleteSubscription, fetchSubscriptions } from '../api/subscriptions';
import { LoadingState } from '../components/LoadingState';
import { ApiErrorView } from '../features/errors/ApiErrorView';
import { schemaErrors, showFormError } from '../utils/formErrors';

const { account: texts } = UI_TEXTS;

function toInput(values) {
  return { categoryId: values.categoryId, cityId: values.cityId };
}

function describe(subscription) {
  const category = subscription.category?.name ?? texts.anyCategory;
  const city = subscription.city?.name ?? texts.anyCity;
  return `${category}${UI_TEXTS.dot}${city}`;
}

export function SubscriptionsPage() {
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: queryKeys.subscriptions,
    queryFn: fetchSubscriptions,
  });
  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
  });
  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.cities(false),
    queryFn: () => fetchCities(false),
  });

  const form = useForm({
    initialValues: { categoryId: null, cityId: null },
    validate: (values) => schemaErrors(createSubscriptionSchema, toInput(values)),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions });

  const create = useMutation({
    mutationFn: (input) => createSubscription(input),
    onSuccess: () => {
      notifications.show({
        color: 'ultramarine',
        message: texts.subscriptionCreated,
      });
      form.reset();
      void refresh();
    },
    onError: (error) => showFormError(form, error),
  });

  const remove = useMutation({
    mutationFn: deleteSubscription,
    onSuccess: () => {
      notifications.show({
        color: 'ultramarine',
        message: texts.subscriptionDeleted,
      });
      void refresh();
    },
  });

  if (query.isPending) return <LoadingState />;
  if (query.isError) return <ApiErrorView error={query.error} onRetry={() => query.refetch()} />;

  const subscriptions = query.data;
  const limitReached = subscriptions.length >= MAX_SUBSCRIPTIONS;

  return (
    <Stack gap="lg" maw={760}>
      <Paper withBorder p={{ base: 'md', sm: 'lg' }} component="section">
        <Stack gap="sm">
          <Text size="sm" c="dimmed">
            {texts.subscriptionsText}
          </Text>
          <form
            onSubmit={form.onSubmit((values) =>
              create.mutate(createSubscriptionSchema.parse(toInput(values))),
            )}
          >
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="sm" style={{ alignItems: 'end' }}>
              <Select
                label={UI_TEXTS.exhibitionForm.category}
                placeholder={texts.anyCategory}
                data={categories.map((category) => ({
                  value: String(category.id),
                  label: category.name,
                }))}
                {...form.getInputProps('categoryId')}
              />
              <Select
                label={UI_TEXTS.exhibitionForm.city}
                placeholder={texts.anyCity}
                searchable
                data={cities.map((city) => ({
                  value: String(city.id),
                  label: city.name,
                }))}
                nothingFoundMessage={UI_TEXTS.catalog.empty}
                {...form.getInputProps('cityId')}
              />
              <Button type="submit" loading={create.isPending} disabled={limitReached}>
                {texts.subscribe}
              </Button>
            </SimpleGrid>
          </form>
        </Stack>
      </Paper>

      <Stack gap="sm" component="section">
        <Group justify="space-between">
          <Title order={2} fz={20}>
            {texts.tabs.subscriptions}
          </Title>
          <Text size="sm" c="dimmed">
            {texts.subscriptionsCount(subscriptions.length)}
          </Text>
        </Group>
        {subscriptions.length === 0 ? (
          <Text c="dimmed">{texts.subscriptionsEmpty}</Text>
        ) : (
          subscriptions.map((subscription) => (
            <Paper key={subscription.id} withBorder p="sm">
              <Group justify="space-between" wrap="nowrap" gap="sm">
                <Text fw={600}>{describe(subscription)}</Text>
                <Button
                  variant="default"
                  size="xs"
                  loading={remove.isPending && remove.variables === subscription.id}
                  onClick={() => remove.mutate(subscription.id)}
                >
                  {texts.unsubscribe}
                </Button>
              </Group>
            </Paper>
          ))
        )}
      </Stack>
    </Stack>
  );
}
