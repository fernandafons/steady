/** Disciplan design tokens — calm, low-saturation, nature-inspired. */

export const palette = {
  light: {
    background: '#F7F5F0',
    surface: '#FFFFFF',
    text: '#2F3532',
    textMuted: '#6E756F',
    primary: '#8FA89B',
    shift: '#E3E1DC',
    sleep: '#EEF0F3',
    border: '#E7E4DD',
  },
  dark: {
    background: '#1C1F1E',
    surface: '#252928',
    text: '#ECEAE4',
    textMuted: '#A3A9A4',
    primary: '#8FA89B',
    shift: '#33373A',
    sleep: '#22262B',
    border: '#313533',
  },
} as const;

/** Activity accent colours, offered when creating an activity. */
export const activityColors = ['#8FA89B', '#9AB0C4', '#D9C6A5', '#C99B86', '#B7AECB', '#A7B48A'] as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
export const radius = { sm: 10, md: 16, lg: 20 } as const;

export type ThemeName = keyof typeof palette;
export type ThemeColors = (typeof palette)[ThemeName];
