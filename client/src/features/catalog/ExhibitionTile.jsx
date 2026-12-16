import { buildPath, PAGE_ROUTES } from '@app/shared';
import { Paper, Stack, Text } from '@mantine/core';
import { Link } from 'react-router';
import { ExhibitionCover } from '../../components/ExhibitionCover';
import { formatDateRangeShort, formatPlace } from '../../utils/format';
import classes from './ExhibitionListCard.module.css';

const COVER_RATIO = 1.7;

export function ExhibitionTile({ exhibition }) {
  return (
    <Paper withBorder p="xs" pos="relative" className={classes.tile}>
      <ExhibitionCover
        id={exhibition.id}
        imageUrl={exhibition.imageUrl}
        alt={exhibition.title}
        ratio={COVER_RATIO}
        radius="sm"
      />
      <Stack gap={2} mt="xs">
        <Text component="h3" fw={700} size="sm" lh={1.25} lineClamp={2}>
          {/* Растянутая ссылка: вся плитка нажимается, фокус - на названии. */}
          <Link
            to={buildPath(PAGE_ROUTES.EXHIBITION, { id: exhibition.id })}
            className={classes.link}
          >
            {exhibition.title}
          </Link>
        </Text>
        <Text size="xs" lineClamp={2}>
          {formatPlace(exhibition.cityName, exhibition.address)}
        </Text>
        <Text size="xs" c="dimmed">
          {formatDateRangeShort(exhibition.startDate, exhibition.endDate)}
        </Text>
      </Stack>
    </Paper>
  );
}
