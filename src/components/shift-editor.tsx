import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { MINUTES_PER_DAY, WorkShift } from '@/domain/types';
import { DAY_LABELS, formatClock, minutesOfDay, shiftInterval } from '@/domain/week';
import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

const STEP = 15;
const COMMUTE_OPTIONS = [0, 15, 30, 45, 60];

export interface ShiftDraft {
  id?: string;
  dayIndex: number;
  startClock: number;
  endClock: number;
  commuteBeforeMinutes: number;
  commuteAfterMinutes: number;
}

interface Props {
  visible: boolean;
  draft: ShiftDraft | null;
  onChange: (draft: ShiftDraft) => void;
  onSave: (shift: Omit<WorkShift, 'id'> & { id?: string }) => void;
  onClose: () => void;
}

function wrapClock(value: number): number {
  return ((value % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

function Stepper({
  label,
  value,
  onStep,
}: {
  label: string;
  value: string;
  onStep: (delta: number) => void;
}) {
  const c = useTheme();
  return (
    <View style={styles.field}>
      <Text style={[styles.fieldLabel, { color: c.textMuted }]}>{label}</Text>
      <View style={styles.stepRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Decrease ${label}`}
          onPress={() => onStep(-STEP)}
          style={[styles.stepBtn, { borderColor: c.border, backgroundColor: c.background }]}>
          <Text style={[styles.stepBtnText, { color: c.text }]}>−</Text>
        </Pressable>
        <Text style={[styles.value, { color: c.text }]}>{value}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Increase ${label}`}
          onPress={() => onStep(STEP)}
          style={[styles.stepBtn, { borderColor: c.border, backgroundColor: c.background }]}>
          <Text style={[styles.stepBtnText, { color: c.text }]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export function ShiftEditor({ visible, draft, onChange, onSave, onClose }: Props) {
  const c = useTheme();
  const [error, setError] = useState<string | null>(null);
  if (!draft) return null;

  const interval = shiftInterval(draft.dayIndex, draft.startClock, draft.endClock);
  const durationMin = interval.end - interval.start;
  const overnight = draft.endClock <= draft.startClock;

  const save = () => {
    if (durationMin < 30) {
      setError('A shift needs to be at least 30 minutes.');
      return;
    }
    if (durationMin > 16 * 60) {
      setError('Keep a shift under 16 hours.');
      return;
    }
    setError(null);
    onSave({
      id: draft.id,
      start: interval.start,
      end: interval.end,
      commuteBeforeMinutes: draft.commuteBeforeMinutes,
      commuteAfterMinutes: draft.commuteAfterMinutes,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.sheet, { backgroundColor: c.surface, borderColor: c.border }]}
          onPress={(e) => e.stopPropagation()}>
          <Text style={[styles.title, { color: c.text }]}>
            {draft.id ? 'Edit shift' : 'Add shift'} · {DAY_LABELS[draft.dayIndex]}
          </Text>
          <Text style={[styles.hint, { color: c.textMuted }]}>
            15-minute steps. If finish is earlier than start, it runs overnight.
          </Text>

          <Stepper
            label="Starts"
            value={formatClock(draft.startClock)}
            onStep={(delta) => onChange({ ...draft, startClock: wrapClock(draft.startClock + delta) })}
          />
          <Stepper
            label="Finishes"
            value={`${formatClock(draft.endClock)}${overnight ? ' next day' : ''}`}
            onStep={(delta) => onChange({ ...draft, endClock: wrapClock(draft.endClock + delta) })}
          />

          <Text style={[styles.fieldLabel, { color: c.textMuted }]}>Commute each way</Text>
          <View style={styles.chips}>
            {COMMUTE_OPTIONS.map((mins) => {
              const selected = draft.commuteBeforeMinutes === mins;
              return (
                <Pressable
                  key={mins}
                  onPress={() =>
                    onChange({ ...draft, commuteBeforeMinutes: mins, commuteAfterMinutes: mins })
                  }
                  style={[
                    styles.chip,
                    { borderColor: selected ? c.primary : c.border, backgroundColor: selected ? c.sleep : c.background },
                  ]}>
                  <Text style={{ color: c.text, fontWeight: selected ? '600' : '400' }}>
                    {mins === 0 ? 'None' : `${mins}m`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={[styles.duration, { color: c.textMuted }]}>
            {Math.floor(durationMin / 60)}h {durationMin % 60 ? `${durationMin % 60}m` : ''} on shift
            {draft.commuteBeforeMinutes
              ? ` · ${draft.commuteBeforeMinutes * 2}m commute`
              : ''}
          </Text>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <Pressable onPress={onClose} style={[styles.btn, { borderColor: c.border }]}>
              <Text style={{ color: c.text }}>Cancel</Text>
            </Pressable>
            <Pressable onPress={save} style={[styles.btn, styles.primary, { backgroundColor: c.primary }]}>
              <Text style={styles.primaryLabel}>Save shift</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function draftFromShift(shift: WorkShift, dayIndex: number): ShiftDraft {
  return {
    id: shift.id,
    dayIndex,
    startClock: minutesOfDay(shift.start),
    endClock: minutesOfDay(shift.end),
    commuteBeforeMinutes: shift.commuteBeforeMinutes,
    commuteAfterMinutes: shift.commuteAfterMinutes,
  };
}

export function emptyDraft(dayIndex: number): ShiftDraft {
  return {
    dayIndex,
    startClock: 9 * 60,
    endClock: 17 * 60,
    commuteBeforeMinutes: 30,
    commuteAfterMinutes: 30,
  };
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: {
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: { fontSize: 22, fontWeight: '600' },
  hint: { fontSize: 14, lineHeight: 20, marginTop: -spacing.xs },
  field: { gap: spacing.sm },
  fieldLabel: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase' },
  stepRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  stepBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: { fontSize: 24, fontWeight: '500' },
  value: { fontSize: 28, fontWeight: '600', fontVariant: ['tabular-nums'] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radius.sm, borderWidth: 1 },
  duration: { fontSize: 14 },
  error: { color: '#C45C4A', fontSize: 14 },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  btn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  primary: { borderWidth: 0 },
  primaryLabel: { color: '#1C1F1E', fontWeight: '600' },
});
