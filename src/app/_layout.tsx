import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { usePlannerStore } from '@/store/planner-store';
import { palette } from '@/theme/tokens';

export default function RootLayout() {
  const hydrate = usePlannerStore((s) => s.hydrate);
  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const c = palette[scheme];
  const base = scheme === 'dark' ? DarkTheme : DefaultTheme;

  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.background, primary: c.primary } }}>
      <NativeTabs backgroundColor={c.background} tintColor={c.primary}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>Week</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar" md="calendar_view_week" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="today">
          <NativeTabs.Trigger.Label>Today</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="sun.max" md="today" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="activities">
          <NativeTabs.Trigger.Label>Activities</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="square.stack" md="category" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="insights">
          <NativeTabs.Trigger.Label>Insights</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="leaf" md="eco" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
