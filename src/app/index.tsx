import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { draftFromShift, emptyDraft, ShiftDraft, ShiftEditor } from '@/components/shift-editor';
import { buildWeekConstraints } from '@/domain/constraints';
import { DEFAULT_PREFERENCES, MINUTES_PER_DAY, WorkShift } from '@/domain/types';
import {
  clipToDay,
  formatDayHeading,
  formatShiftTimes,
  formatWeekRange,
  shiftWeekId,
  shiftsOnDay,
  weekIdFromDate,
} from '@/domain/week';
import { previousWeekId, usePlannerStore } from '@/store/planner-store';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

function DayTrack({ shifts, dayIndex }: { shifts: WorkShift[]; dayIndex: number }) {
  const c = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: c.background }]}>
      {shifts.map((shift) => {
        const clip = clipToDay(shift, dayIndex);
        if (!clip) return null;
        const left = ((clip.start % MINUTES_PER_DAY) / MINUTES_PER_DAY) * 100;
        const width = ((clip.end - clip.start) / MINUTES_PER_DAY) * 100;
        return (
          <View
            key={shift.id}
            style={[styles.trackBlock, { left: `${left}%`, width: `${width}%`, backgroundColor: c.primary }]}
          />
        );
      })}
    </View>
  );
}

export default function WeekScreen() {
  const c = useTheme();
  const hydrated = usePlannerStore((s) => s.hydrated);
  const shiftsByWeek = usePlannerStore((s) => s.shiftsByWeek);
  const addShift = usePlannerStore((s) => s.addShift);
  const updateShift = usePlannerStore((s) => s.updateShift);
  const removeShift = usePlannerStore((s) => s.removeShift);
  const copyWeek = usePlannerStore((s) => s.copyWeek);

  const thisWeekId = weekIdFromDate(new Date());
  const [weekId, setWeekId] = useState(shiftWeekId(thisWeekId, 1));
  const [draft, setDraft] = useState<ShiftDraft | null>(null);

  const shifts = useMemo(() => shiftsByWeek[weekId] ?? [], [shiftsByWeek, weekId]);
  const lastWeekId = previousWeekId(weekId);
  const lastWeekShifts = shiftsByWeek[lastWeekId] ?? [];
  const isNextWeek = weekId === shiftWeekId(thisWeekId, 1);
  const isThisWeek = weekId === thisWeekId;

  const { freeWindows, sleep } = useMemo(
    () => buildWeekConstraints({ shifts, events: [], preferences: DEFAULT_PREFERENCES }),
    [shifts],
  );
  const freeHours = freeWindows.reduce((sum, w) => sum + (w.end - w.start), 0) / 60;
  const shortNights = sleep.filter((s) => s.short).length;
  const workHours = shifts.reduce((sum, s) => sum + (s.end - s.start), 0) / 60;

  const saveDraft = (shift: Omit<WorkShift, 'id'> & { id?: string }) => {
    if (shift.id) updateShift(weekId, { ...shift, id: shift.id });
    else addShift(weekId, shift);
    setDraft(null);
  };

  if (!hydrated) {
    return <AppScreen title="Your week" subtitle="Loading your rota…" />;
  }

  return (
    <AppScreen
      title="Your week"
      subtitle={
        isNextWeek
          ? 'Add next week’s shifts. Leave days blank when you’re off.'
          : isThisWeek
            ? 'This week’s rota. Use the arrows to plan next week.'
            : 'Work hours for this week. Days with no shift are days off.'
      }>
      <View style={styles.weekNav}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          onPress={() => setWeekId((id) => shiftWeekId(id, -1))}
          style={[styles.navBtn, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Text style={[styles.navBtnLabel, { color: c.text }]}>‹</Text>
        </Pressable>
        <View style={styles.weekMeta}>
          <Text style={[styles.weekRange, { color: c.text }]}>{formatWeekRange(weekId)}</Text>
          <Text style={{ color: c.textMuted, fontSize: 13 }}>
            {isNextWeek ? 'Next week' : isThisWeek ? 'This week' : 'Week of'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next week"
          onPress={() => setWeekId((id) => shiftWeekId(id, 1))}
          style={[styles.navBtn, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Text style={[styles.navBtnLabel, { color: c.text }]}>›</Text>
        </Pressable>
      </View>

      {shifts.length === 0 && lastWeekShifts.length > 0 ? (
        <Pressable
          onPress={() => copyWeek(lastWeekId, weekId)}
          style={[styles.copyBtn, { borderColor: c.border, backgroundColor: c.surface }]}>
          <Text style={{ color: c.text, fontWeight: '600' }}>Copy last week’s rota</Text>
        </Pressable>
      ) : null}

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        {DAY_RANGE.map((dayIndex) => {
          const dayShifts = shiftsOnDay(shifts, dayIndex);
          return (
            <View
              key={dayIndex}
              style={[styles.dayRow, { borderTopColor: c.border, borderTopWidth: dayIndex === 0 ? 0 : StyleSheet.hairlineWidth }]}>
              <View style={styles.dayHead}>
                <Text style={[styles.dayLabel, { color: c.text }]}>{formatDayHeading(weekId, dayIndex)}</Text>
                <Pressable onPress={() => setDraft(emptyDraft(dayIndex))} hitSlop={8}>
                  <Text style={{ color: c.primary, fontWeight: '600' }}>Add shift</Text>
                </Pressable>
              </View>
              <DayTrack shifts={dayShifts} dayIndex={dayIndex} />
              {dayShifts.length === 0 ? (
                <Text style={{ color: c.textMuted, fontSize: 14 }}>Day off</Text>
              ) : (
                dayShifts.map((shift) => (
                  <View key={shift.id} style={styles.shiftRow}>
                    <Pressable
                      style={{ flex: 1 }}
                      onPress={() => setDraft(draftFromShift(shift, dayIndex))}>
                      <Text style={[styles.shiftTimes, { color: c.text }]}>{formatShiftTimes(shift)}</Text>
                      <Text style={{ color: c.textMuted, fontSize: 13 }}>
                        {shift.commuteBeforeMinutes
                          ? `${shift.commuteBeforeMinutes}m commute each way`
                          : 'No commute'}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => removeShift(weekId, shift.id)} hitSlop={8}>
                      <Text style={{ color: c.textMuted }}>Remove</Text>
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.stat, { color: c.text }]}>
          {workHours ? `${workHours.toFixed(1)} h at work` : 'No shifts yet'}
        </Text>
        <Text style={{ color: c.textMuted }}>
          {freeHours.toFixed(1)} h free ·{' '}
          {shortNights === 0 ? 'full sleep every night' : `${shortNights} short night(s)`}
        </Text>
      </View>

      <ShiftEditor
        visible={draft !== null}
        draft={draft}
        onChange={setDraft}
        onSave={saveDraft}
        onClose={() => setDraft(null)}
      />
    </AppScreen>
  );
}

const DAY_RANGE = [0, 1, 2, 3, 4, 5, 6];

const styles = StyleSheet.create({
  weekNav: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  navBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navBtnLabel: { fontSize: 24, fontWeight: '500', marginTop: -2 },
  weekMeta: { flex: 1, alignItems: 'center', gap: 2 },
  weekRange: { fontSize: 18, fontWeight: '600' },
  copyBtn: {
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.md,
    alignItems: 'center',
  },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.md, gap: spacing.sm },
  dayRow: { gap: spacing.sm, paddingVertical: spacing.md },
  dayHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dayLabel: { fontSize: 16, fontWeight: '600' },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', position: 'relative' },
  trackBlock: { position: 'absolute', top: 0, bottom: 0, borderRadius: 4 },
  shiftRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  shiftTimes: { fontSize: 16, fontWeight: '500', fontVariant: ['tabular-nums'] },
  stat: { fontSize: 22, fontWeight: '600' },
});
