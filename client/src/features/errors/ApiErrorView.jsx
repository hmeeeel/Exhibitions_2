import { ERROR_MESSAGES, UI_TEXTS } from '@app/shared';
import { ApiError } from '../../api/http';
import { ErrorState } from '../../components/ErrorState';
import { ForbiddenPage } from '../../pages/ForbiddenPage';
import { NotFoundPage } from '../../pages/NotFoundPage';

const FORBIDDEN_STATUS = 403;
const NOT_FOUND_STATUS = 404;

export function ApiErrorView({ error, onRetry }) {
  if (error instanceof ApiError && error.status === NOT_FOUND_STATUS) return <NotFoundPage />;
  if (error instanceof ApiError && error.status === FORBIDDEN_STATUS) return <ForbiddenPage />;
  const message = error instanceof ApiError ? error.message : ERROR_MESSAGES.INTERNAL_ERROR;
  return <ErrorState title={UI_TEXTS.loadError} message={message} onRetry={onRetry} />;
}
