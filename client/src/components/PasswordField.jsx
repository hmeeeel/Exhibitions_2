import { UI_TEXTS } from '@app/shared';
import { Button, TextInput } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';

const TOGGLE_WIDTH = 92;

export function PasswordField(props) {
  const [visible, { toggle }] = useDisclosure(false);
  return (
    <TextInput
      {...props}
      type={visible ? 'text' : 'password'}
      rightSectionWidth={TOGGLE_WIDTH}
      rightSection={
        <Button
          variant="subtle"
          color="dark"
          size="compact-xs"
          onClick={toggle}
          aria-pressed={visible}
        >
          {visible ? UI_TEXTS.hidePassword : UI_TEXTS.showPassword}
        </Button>
      }
    />
  );
}
