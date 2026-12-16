import {
  ERROR_CODES,
  ERROR_MESSAGES,
  MS_PER_MINUTE,
  MS_PER_SECOND,
  NOTICE_LONG_MS,
  UI_TEXTS,
} from '@app/shared';
import { Button, Stack, Text } from '@mantine/core';
import { notifications } from '@mantine/notifications';
import { resendVerification } from '../../api/auth';
import { ApiError } from '../../api/http';

const TOO_MANY_REQUESTS_STATUS = 429;
const SECONDS_PER_MINUTE = MS_PER_MINUTE / MS_PER_SECOND;

function retryAfterMinutes(error) {
  const seconds = error.retryAfterSeconds ?? SECONDS_PER_MINUTE;
  return Math.max(1, Math.ceil(seconds / SECONDS_PER_MINUTE));
}

async function resendAndNotify() {
  try {
    await resendVerification();
    notifications.show({
      color: 'ultramarine',
      message: UI_TEXTS.verificationSent,
    });
  } catch (error) {
    showApiError(error);
  }
}

function messageFor(error) {
  if (!(error instanceof ApiError)) return ERROR_MESSAGES.INTERNAL_ERROR;
  if (error.status === TOO_MANY_REQUESTS_STATUS) {
    return UI_TEXTS.tooManyRequests(retryAfterMinutes(error));
  }
  return error.message || ERROR_MESSAGES[error.code];
}

export function showApiError(error) {
  if (error instanceof ApiError && error.code === ERROR_CODES.EMAIL_NOT_VERIFIED) {
    notifications.show({
      color: 'ultramarine',
      autoClose: NOTICE_LONG_MS,
      message: (
        <Stack gap="xs" align="flex-start">
          <Text size="sm">{ERROR_MESSAGES.EMAIL_NOT_VERIFIED}</Text>
          <Button size="xs" variant="light" onClick={resendAndNotify}>
            {UI_TEXTS.resendVerification}
          </Button>
        </Stack>
      ),
    });
    return;
  }
  notifications.show({
    color: 'red',
    title: UI_TEXTS.errorTitle,
    message: messageFor(error),
  });
}
