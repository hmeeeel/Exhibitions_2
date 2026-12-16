import { UI_TEXTS } from '@app/shared';
import { Button } from '@mantine/core';
import { Link, useLocation } from 'react-router';
import { buildLoginPath } from '../../utils/safeNext';
import { useAuth } from '../auth/authContext';
import { useToggleSaved } from './useToggleSaved';

export function SaveButton({ exhibitionId, isSaved, emphasis = 'outline', ...buttonProps }) {
  const { user } = useAuth();
  const location = useLocation();
  const toggle = useToggleSaved();

  if (!user) {
    return (
      <Button
        {...buttonProps}
        variant={emphasis === 'filled' ? 'filled' : 'default'}
        component={Link}
        to={buildLoginPath(location.pathname + location.search)}
      >
        {UI_TEXTS.addToList}
      </Button>
    );
  }
  if (isSaved === undefined) return null;

  const idleVariant = emphasis === 'filled' ? 'filled' : 'default';
  return (
    <Button
      {...buttonProps}
      variant={isSaved ? 'light' : idleVariant}
      aria-pressed={isSaved}
      onClick={() => toggle.mutate({ exhibitionId, save: !isSaved })}
    >
      {isSaved ? UI_TEXTS.removeFromList : UI_TEXTS.addToList}
    </Button>
  );
}
