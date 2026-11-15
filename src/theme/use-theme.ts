import { useColorScheme } from 'react-native';

import { palette, ThemeColors } from './tokens';

export function useTheme(): ThemeColors {
  return palette[useColorScheme() === 'dark' ? 'dark' : 'light'];
}
