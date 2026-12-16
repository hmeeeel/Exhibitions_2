// Форма выставки - ОДНА для заявки пользователя и для администратора
// Поля: название, описание, город, категория, площадка и адрес, даты, стоимость, место на карте,
// фото обложки. Правила - из submissionSchema (@app/shared), те же, что проверяет сервер.
import { FIELD_RULES, submissionSchema, UI_TEXTS, VALIDATION_MESSAGES } from '@app/shared';
import {
  Button,
  Input,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { useMutation, useQuery } from '@tanstack/react-query';
import { fetchCategories, fetchCities } from '../../api/dictionaries';
import { ApiError } from '../../api/http';
import { queryKeys } from '../../api/queryKeys';
import { applyServerErrors, schemaErrors } from '../../utils/formErrors';
import { showApiError } from '../errors/showApiError';
import { LocationPicker } from '../map/LocationPicker';
import { ImageUploadField } from './ImageUploadField';

const { exhibitionForm: texts } = UI_TEXTS;

// Строк в поле описания при показе (дальше поле растёт вместе с текстом).
const DESCRIPTION_MIN_ROWS = 4;
const DESCRIPTION_MAX_ROWS = 12;

/** Значения формы в том виде, в каком их хранят поля (Select - строки, пустая стоимость - ''). */

export const EMPTY_EXHIBITION_FORM = {
  title: '',
  description: '',
  categoryId: null,
  cityId: null,
  address: '',
  point: null,
  startDate: '',
  endDate: '',
  price: '',
  imageUrl: null,
};

/** Выставка с сервера - значения формы (редактирование у администратора). */
export function exhibitionToFormValues(exhibition) {
  return {
    title: exhibition.title,
    description: exhibition.description ?? '',
    categoryId: String(exhibition.categoryId),
    cityId: String(exhibition.cityId),
    address: exhibition.address ?? '',
    point:
      exhibition.lat !== null && exhibition.lng !== null
        ? { lat: exhibition.lat, lng: exhibition.lng }
        : null,
    startDate: exhibition.startDate,
    endDate: exhibition.endDate,
    price: exhibition.price ?? '',
    imageUrl: exhibition.imageUrl,
  };
}

/** Значения формы - тело запроса (до проверки схемой): пустое - null, «не указано». */
function toInput(values) {
  return {
    title: values.title,
    description: values.description,
    categoryId: values.categoryId,
    cityId: values.cityId,
    address: values.address,
    lat: values.point?.lat ?? null,
    lng: values.point?.lng ?? null,
    startDate: values.startDate,
    endDate: values.endDate,
    price: values.price === '' ? null : Number(values.price),
    imageUrl: values.imageUrl,
  };
}

/**
 * Имя поля формы по имени поля запроса: координаты в форме - одно поле «Место на карте».
 * Нужно и для ошибок проверки на клиенте, и для ошибок сервера (details).
 */
function toFormField(field) {
  return field === 'lat' || field === 'lng' ? 'point' : field;
}

function validate(values) {
  const errors = {};
  for (const [field, message] of Object.entries(schemaErrors(submissionSchema, toInput(values)))) {
    errors[toFormField(field)] ??= message;
  }
  // Пустая дата - «обязательное поле», а не «неверный формат».
  if (!values.startDate) errors.startDate = VALIDATION_MESSAGES.required;
  if (!values.endDate) errors.endDate = VALIDATION_MESSAGES.required;
  return errors;
}

export function ExhibitionForm({
  initialValues = EMPTY_EXHIBITION_FORM,
  submitLabel,
  onSubmit,
  onSuccess,
  resetOnSuccess = false,
}) {
  const form = useForm({ initialValues, validate });

  const { data: categories = [] } = useQuery({
    queryKey: queryKeys.categories,
    queryFn: fetchCategories,
  });
  // В форме нужны все города, а не только те, где уже есть выставки.
  const { data: cities = [] } = useQuery({
    queryKey: queryKeys.cities(false),
    queryFn: () => fetchCities(false),
  });

  const mutation = useMutation({
    mutationFn: onSubmit,
    onSuccess: () => {
      if (resetOnSuccess) form.reset();
      onSuccess();
    },
    onError: (error) => {
      // 400 с details - под полями; остальное (409 лимит, 403 адрес не подтверждён) - сообщением.
      if (error instanceof ApiError) {
        const details = error.details.map((detail) => ({
          ...detail,
          field: toFormField(detail.field),
        }));
        if (applyServerErrors(form, details)) return;
      }
      showApiError(error);
    },
  });

  return (
    <form
      onSubmit={form.onSubmit((values) => mutation.mutate(submissionSchema.parse(toInput(values))))}
      noValidate
    >
      <Stack gap="sm">
        <TextInput
          label={texts.title}
          required
          maxLength={FIELD_RULES.title.max}
          {...form.getInputProps('title')}
        />
        <Textarea
          label={texts.description}
          description={texts.descriptionHint}
          autosize
          minRows={DESCRIPTION_MIN_ROWS}
          maxRows={DESCRIPTION_MAX_ROWS}
          maxLength={FIELD_RULES.description.max}
          {...form.getInputProps('description')}
        />
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
          <Select
            label={texts.city}
            placeholder={texts.choose}
            required
            searchable
            data={cities.map((city) => ({
              value: String(city.id),
              label: city.name,
            }))}
            nothingFoundMessage={UI_TEXTS.catalog.empty}
            {...form.getInputProps('cityId')}
          />
          <Select
            label={texts.category}
            placeholder={texts.choose}
            required
            data={categories.map((category) => ({
              value: String(category.id),
              label: category.name,
            }))}
            {...form.getInputProps('categoryId')}
          />
        </SimpleGrid>
        <TextInput
          label={texts.address}
          placeholder={texts.addressPlaceholder}
          description={texts.addressHint}
          maxLength={FIELD_RULES.address.max}
          {...form.getInputProps('address')}
        />
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing="sm">
          {/* Встроенный выбор даты браузера: доступен с клавиатуры, значение сразу 'YYYY-MM-DD'. */}
          <TextInput
            type="date"
            label={texts.startDate}
            required
            {...form.getInputProps('startDate')}
          />
          <TextInput
            type="date"
            label={texts.endDate}
            required
            min={form.values.startDate || undefined}
            {...form.getInputProps('endDate')}
          />
        </SimpleGrid>
        <NumberInput
          label={texts.price}
          description={texts.priceHint}
          min={FIELD_RULES.price.min}
          max={FIELD_RULES.price.max}
          decimalScale={FIELD_RULES.price.scale}
          decimalSeparator=","
          hideControls
          maw={280}
          {...form.getInputProps('price')}
        />
        <Input.Wrapper label={texts.point} description={texts.pointHint} error={form.errors.point}>
          <div style={{ marginTop: 6 }}>
            <LocationPicker
              value={form.values.point}
              onChange={(point) => form.setFieldValue('point', point)}
            />
          </div>
        </Input.Wrapper>
        <ImageUploadField
          value={form.values.imageUrl}
          onChange={(url) => form.setFieldValue('imageUrl', url)}
          error={form.errors.imageUrl}
        />
        <Button
          type="submit"
          loading={mutation.isPending}
          mt="xs"
          style={{ alignSelf: 'flex-start' }}
        >
          {submitLabel}
        </Button>
      </Stack>
    </form>
  );
}
