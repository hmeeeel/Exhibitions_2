import '@mantine/core/styles.css';
import '@mantine/dates/styles.css';
import '@mantine/notifications/styles.css';
import '@mantine/dropzone/styles.css';
import '@fontsource-variable/inter';
import './global.css';
import 'dayjs/locale/ru';

import { MantineProvider } from '@mantine/core';
import { DatesProvider } from '@mantine/dates';
import { ModalsProvider } from '@mantine/modals';
import { Notifications } from '@mantine/notifications';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import { cssVariablesResolver, theme } from './theme';

const MONDAY = 1;

export function Providers({ children }) {
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      defaultColorScheme="light"
    >
      <DatesProvider settings={{ locale: 'ru', firstDayOfWeek: MONDAY }}>
        <QueryClientProvider client={queryClient}>
          <ModalsProvider
            modalProps={{
              transitionProps: { duration: 0 },
              withCloseButton: false,
            }}
          >
            <Notifications position="top-right" transitionDuration={0} />
            {children}
          </ModalsProvider>
        </QueryClientProvider>
      </DatesProvider>
    </MantineProvider>
  );
}
