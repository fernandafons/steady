import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PlaceholderScreen } from '@/components/placeholder-screen';
import { buildWeekConstraints } from '@/domain/constraints';
import { DEFAULT_PREFERENCES, MINUTES_PER_DAY, WorkShift } from '@/domain/types';
import { useTheme } from '@/theme/use-theme';

const h = (day: number, hh: number, mm = 0) => day * MINUTES_PER_DAY + hh * 60 + mm;

// Sample rota until shift entry exists: a mix of early and late shifts.
const SAMPLE_SHIFTS: WorkShift[] = [
  { id: 'mon', start: h(0, 7), end: h(0, 15), commuteBeforeMinutes: 30, commuteAfterMinutes: 30 },
  { id: 'tue', start: h(1, 15), end: h(1, 23, 30), commuteBeforeMinutes: 30, commuteAfterMinutes: 30 },
  { id: 'thu', start: h(3, 9), end: h(3, 17), commuteBeforeMinutes: 30, commuteAfterMinutes: 30 },
  { id: 'sat', start: h(5, 12), end: h(5, 22), commuteBeforeMinutes: 30, commuteAfterMinutes: 30 },
];

export default function WeekScreen() {
  const c = useTheme();
  const { freeWindows, sleep } = useMemo(
    () => buildWeekConstraints({ shifts: SAMPLE_SHIFTS, events: [], preferences: DEFAULT_PREFERENCES }),
    [],
  );
  const freeHours = freeWindows.reduce((s, w) => s + (w.end - w.start), 0) / 60;
  const shortNights = sleep.filter((s) => s.short).length;

  return (
    <PlaceholderScreen title="Your week" subtitle="Calendar grid coming soon. Sample rota for now:">
      <Text style={[styles.stat, { color: c.text }]}>{freeHours.toFixed(1)} h of free time</Text>
      <Text style={{ color: c.textMuted }}>
        {freeWindows.length} free windows ·{' '}
        {shortNights === 0 ? 'full sleep every night' : `${shortNights} short night(s)`}
      </Text>
    </PlaceholderScreen>
  );
}

const styles = StyleSheet.create({
  stat: { fontSize: 24, fontWeight: '600' },
});
