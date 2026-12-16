import { getExhibitionStatus, UI_TEXTS } from '@app/shared';
import { Badge, Group } from '@mantine/core';
import classes from './StatusBadges.module.css';

export function StatusBadges({ startDate, endDate, categoryName }) {
  const status = getExhibitionStatus(startDate, endDate);
  return (
    <Group gap={6}>
      <Badge className={classes[status]} size="sm" tt="none">
        {UI_TEXTS.exhibitionStatus[status]}
      </Badge>
      {categoryName && (
        <Badge className={classes.category} size="sm" tt="none">
          {categoryName}
        </Badge>
      )}
    </Group>
  );
}
