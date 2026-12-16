import { ERROR_CODES, ERROR_MESSAGES, IMAGE_UPLOAD, UI_TEXTS } from '@app/shared';
import { Button, Group, Image, Input, Stack, Text } from '@mantine/core';
import { Dropzone } from '@mantine/dropzone';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError } from '../../api/http';
import { uploadImage } from '../../api/uploads';
import { showApiError } from '../errors/showApiError';

const { exhibitionForm: texts } = UI_TEXTS;

const ACCEPTED_TYPES = Object.keys(IMAGE_UPLOAD.types);
const PREVIEW_HEIGHT = 180;

export function ImageUploadField({ value, onChange, error }) {
  const [fileError, setFileError] = useState(null);

  const upload = useMutation({
    mutationFn: uploadImage,
    onSuccess: (url) => {
      setFileError(null);
      onChange(url);
    },
    onError: (uploadError) => {
      const isFileProblem =
        uploadError instanceof ApiError &&
        (uploadError.code === ERROR_CODES.INVALID_IMAGE ||
          uploadError.code === ERROR_CODES.PAYLOAD_TOO_LARGE);
      if (isFileProblem) setFileError(ERROR_MESSAGES.INVALID_IMAGE);
      else showApiError(uploadError);
    },
  });

  function handleDrop(files) {
    const [file] = files;
    if (file) upload.mutate(file);
  }

  return (
    <Input.Wrapper label={texts.cover} error={fileError ?? error}>
      <Stack gap="xs" mt={4}>
        {value && (
          <Image src={value} alt={texts.coverAlt} h={PREVIEW_HEIGHT} fit="cover" radius="md" />
        )}
        <Dropzone
          onDrop={handleDrop}
          onReject={() => setFileError(ERROR_MESSAGES.INVALID_IMAGE)}
          accept={ACCEPTED_TYPES}
          maxSize={IMAGE_UPLOAD.maxBytes}
          multiple={false}
          disabled={upload.isPending}
          p={value ? 'sm' : 'xl'}
          aria-label={texts.dropzone}
        >
          <Stack gap={2} align="center" style={{ pointerEvents: 'none' }}>
            <Text size="sm" fw={500}>
              {upload.isPending ? texts.uploading : texts.dropzone}
            </Text>
            {!value && (
              <Text size="xs" c="dimmed">
                {texts.dropzoneHint}
              </Text>
            )}
          </Stack>
        </Dropzone>
        {value && (
          <Group gap="xs">
            <Button variant="default" size="xs" onClick={() => onChange(null)}>
              {texts.removeCover}
            </Button>
          </Group>
        )}
      </Stack>
    </Input.Wrapper>
  );
}
