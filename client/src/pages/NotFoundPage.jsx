import { PAGE_ROUTES, UI_TEXTS } from '@app/shared';
import { Button } from '@mantine/core';
import { Link } from 'react-router';
import { MessagePage } from '../components/MessagePage';

export function NotFoundPage() {
  return (
    <MessagePage
      title={UI_TEXTS.notFoundTitle}
      text={UI_TEXTS.notFoundText}
      action={
        <Button component={Link} to={PAGE_ROUTES.HOME} variant="default">
          {UI_TEXTS.toCatalog}
        </Button>
      }
    />
  );
}
