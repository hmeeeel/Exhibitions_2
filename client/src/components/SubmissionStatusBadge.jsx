import { UI_TEXTS } from '@app/shared';
import { Badge } from '@mantine/core';
import classes from './StatusBadges.module.css';

export function SubmissionStatusBadge({ status }) {
  return (
    <Badge className={classes[status]} size="sm" tt="none">
      {UI_TEXTS.submissionStatus[status]}
    </Badge>
  );
}
