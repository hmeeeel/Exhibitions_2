import { buildPath, PAGE_ROUTES } from '@app/shared';
import { Group, Paper, Stack, Text } from '@mantine/core';
import { Link } from 'react-router';
import { ExhibitionCover } from '../../components/ExhibitionCover';
import { StatusBadges } from '../../components/StatusBadges';
import { formatDateRangeShort, formatPlace } from '../../utils/format';
import classes from './ExhibitionListCard.module.css';

const COVER_RATIO = 0.95;

export function ExhibitionListCard({ exhibition, active = false, onHover, action }) {
  const link = buildPath(PAGE_ROUTES.EXHIBITION, { id: exhibition.id });
  return (
    <Paper
      withBorder
      className={classes.card}
      data-active={active || undefined}
      onMouseEnter={() => onHover?.(exhibition.id)}
      onMouseLeave={() => onHover?.(null)}
    >
      <div className={classes.cover}>
        <ExhibitionCover
          id={exhibition.id}
          imageUrl={exhibition.imageUrl}
          alt={exhibition.title}
          ratio={COVER_RATIO}
          radius="sm"
        />
      </div>
      <Stack gap={4} className={classes.body}>
        <StatusBadges
          startDate={exhibition.startDate}
          endDate={exhibition.endDate}
          categoryName={exhibition.categoryName}
        />
        <Text component="h3" fw={700} lh={1.25} lineClamp={2} mt={2}>
          {/* Растянутая ссылка: ::after закрывает всю карточку (см. CSS), фокус - на названии. */}
          <Link
            to={link}
            className={classes.link}
            onFocus={() => onHover?.(exhibition.id)}
            onBlur={() => onHover?.(null)}
          >
            {exhibition.title}
          </Link>
        </Text>
        <Text size="sm" lineClamp={2}>
          {formatPlace(exhibition.cityName, exhibition.address)}
        </Text>
        <Text size="sm" c="dimmed">
          {formatDateRangeShort(exhibition.startDate, exhibition.endDate)}
        </Text>
        {action && (
          <Group gap="xs" mt={4} className={classes.action}>
            {action}
          </Group>
        )}
      </Stack>
    </Paper>
  );
}
