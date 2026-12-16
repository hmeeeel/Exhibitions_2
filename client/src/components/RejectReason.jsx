import { UI_TEXTS } from '@app/shared';
import { Text } from '@mantine/core';
import classes from './StatusBadges.module.css';

export function RejectReason({ reason }) {
  return (
    <Text size="sm" className={classes.reason}>
      {UI_TEXTS.account.rejectReason(reason)}
    </Text>
  );
}
