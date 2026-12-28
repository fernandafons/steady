import { AppScreen } from '@/components/app-screen';
import { DEFAULT_PREFERENCES } from '@/domain/types';
import { buildWeekConstraints } from '@/domain/constraints';
import { dayIndexFromDate, formatClock, formatShiftTimes, minutesOfDay, shiftsOnDay, weekIdFromDate } from '@/domain/week';
import { usePlannerStore } from '@/store/planner-store';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';
import { StyleSheet, Text, View } from 'react-native';

export default function TodayScreen() {
  const c = useTheme();
  const hydrated = usePlannerStore((s) => s.hydrated);
  const shiftsByWeek = usePlannerStore((s) => s.shiftsByWeek);
  const now = new Date();
  const weekId = weekIdFromDate(now);
  const dayIndex = dayIndexFromDate(now);
  const shifts = shiftsOnDay(shiftsByWeek[weekId] ?? [], dayIndex);
  const { sleep } = buildWeekConstraints({
    shifts: shiftsByWeek[weekId] ?? [],
    events: [],
    preferences: DEFAULT_PREFERENCES,
  });
  const tonight = sleep.find((s) => s.start >= dayIndex * 24 * 60);

  if (!hydrated) {
    return <AppScreen title="Today" subtitle="Loading…" />;
  }

  return (
    <AppScreen title="Today" subtitle="Shifts on the calendar for this date. Planned activities will land here next.">
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        {shifts.length === 0 ? (
          <Text style={{ color: c.textMuted, fontSize: 16, lineHeight: 24 }}>No work shift today.</Text>
        ) : (
          shifts.map((shift) => (
            <View key={shift.id} style={styles.block}>
              <Text style={[styles.time, { color: c.text }]}>{formatShiftTimes(shift)}</Text>
              <Text style={{ color: c.textMuted }}>
                Work
                {shift.commuteBeforeMinutes ? ` · leave ${formatClock(minutesOfDay(shift.start) - shift.commuteBeforeMinutes)}` : ''}
              </Text>
            </View>
          ))
        )}
        {tonight ? (
          <Text style={{ color: c.textMuted, marginTop: spacing.sm }}>
            Sleep {formatClock(minutesOfDay(tonight.start))}–{formatClock(minutesOfDay(tonight.end))}
            {tonight.short ? ' · short night' : ''}
          </Text>
        ) : null}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.lg, gap: spacing.sm },
  block: { gap: 2 },
  time: { fontSize: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
});
