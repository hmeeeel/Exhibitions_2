import { UI_TEXTS } from '@app/shared';
import { Button, Container } from '@mantine/core';
import { isRouteErrorResponse, useRouteError } from 'react-router';
import { ApiError } from '../api/http';
import { MessagePage } from '../components/MessagePage';
import { ForbiddenPage } from './ForbiddenPage';
import { NotFoundPage } from './NotFoundPage';

const FORBIDDEN_STATUS = 403;
const NOT_FOUND_STATUS = 404;

function getErrorStatus(error) {
  if (error instanceof ApiError || isRouteErrorResponse(error)) return error.status;
  return null;
}

function ErrorContent() {
  const status = getErrorStatus(useRouteError());
  if (status === NOT_FOUND_STATUS) return <NotFoundPage />;
  if (status === FORBIDDEN_STATUS) return <ForbiddenPage />;
  return (
    <MessagePage
      title={UI_TEXTS.crashTitle}
      text={UI_TEXTS.crashText}
      action={<Button onClick={() => window.location.reload()}>{UI_TEXTS.reload}</Button>}
    />
  );
}

export function RouteErrorPage() {
  return (
    <Container size="lg" px="md">
      <ErrorContent />
    </Container>
  );
}
