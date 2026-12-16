import { BRAND_COLORS, BRAND_FONT } from '@app/shared';
import { Button, createTheme, Input } from '@mantine/core';

const ultramarine = [...BRAND_COLORS.ultramarine];

const CONTROL_HEIGHT = '44px';
const NO_TRANSITION = { transitionProps: { duration: 0 } };

function isRegularSize(size) {
  return size === undefined || size === 'sm' || size === 'md';
}

export const theme = createTheme({
  colors: { ultramarine },
  primaryColor: 'ultramarine',
  primaryShade: BRAND_COLORS.ultramarineShade,
  black: BRAND_COLORS.graphite,
  white: BRAND_COLORS.paper,
  fontFamily: BRAND_FONT,
  headings: {
    fontFamily: BRAND_FONT,
    fontWeight: '700',
    sizes: {
      h1: { fontSize: 'clamp(26px, 3.4vw, 38px)', lineHeight: '1.1' },
      h2: { fontSize: '24px', lineHeight: '1.1' },
      h3: { fontSize: '18px', lineHeight: '1.1' },
      h4: { fontSize: '16px', lineHeight: '1.1' },
      h5: { fontSize: '15px', lineHeight: '1.1' },
      h6: { fontSize: '13px', lineHeight: '1.1' },
    },
  },
  radius: { xs: '9px', sm: '10px', md: '12px', lg: '14px', xl: '18px' },
  defaultRadius: 'sm',
  cursorType: 'pointer',
  focusRing: 'auto',
  activeClassName: '',
  components: {
    Button: Button.extend({
      vars: (_theme, props) =>
        isRegularSize(props.size) ? { root: { '--button-height': CONTROL_HEIGHT } } : { root: {} },
    }),
    Input: Input.extend({
      vars: (_theme, props) =>
        isRegularSize(props.size)
          ? { wrapper: { '--input-height': CONTROL_HEIGHT } }
          : { wrapper: {} },
    }),
    Card: { defaultProps: { withBorder: true, shadow: 'none', radius: 'lg' } },
    Paper: { defaultProps: { radius: 'lg' } },
    Badge: {
      defaultProps: { radius: 'xl', tt: 'none' },
      styles: {
        root: { flex: 'none', maxWidth: 'none' },
        label: { overflow: 'visible' },
      },
    },
    Modal: {
      defaultProps: { ...NO_TRANSITION, radius: 'xl', withCloseButton: false },
    },
    Drawer: { defaultProps: NO_TRANSITION },
    Popover: { defaultProps: NO_TRANSITION },
    Menu: { defaultProps: NO_TRANSITION },
    Tooltip: { defaultProps: NO_TRANSITION },
    HoverCard: { defaultProps: NO_TRANSITION },
    Combobox: { defaultProps: NO_TRANSITION },
    LoadingOverlay: { defaultProps: NO_TRANSITION },
    Collapse: { defaultProps: { transitionDuration: 0 } },
    Skeleton: { defaultProps: { animate: false } },
    Notification: { defaultProps: { withCloseButton: false } },
    Pagination: { defaultProps: { withControls: false } },
    // Флажок квадратный (у круглого вида - радиус темы), как в макете.
    Checkbox: { defaultProps: { radius: 4 } },
  },
});

export const cssVariablesResolver = () => ({
  variables: {
    '--app-panel': BRAND_COLORS.panel,
    '--app-line': BRAND_COLORS.line,
    '--app-muted': BRAND_COLORS.muted,
    '--app-accent-soft': BRAND_COLORS.accentSoft,
    '--app-success': BRAND_COLORS.success,
    '--app-success-soft': BRAND_COLORS.successSoft,
    '--app-warning': BRAND_COLORS.warning,
    '--app-warning-soft': BRAND_COLORS.warningSoft,
    '--app-danger': BRAND_COLORS.danger,
    '--app-danger-soft': BRAND_COLORS.dangerSoft,
    '--app-scrim': BRAND_COLORS.scrim,
  },
  light: {
    '--mantine-color-body': BRAND_COLORS.paper,
    '--mantine-color-text': BRAND_COLORS.graphite,
    '--mantine-color-dimmed': BRAND_COLORS.muted,
    '--mantine-color-default-border': BRAND_COLORS.line,
    '--mantine-color-default-hover': BRAND_COLORS.panel,
  },
  dark: {},
});
