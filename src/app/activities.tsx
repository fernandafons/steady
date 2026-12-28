import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AppScreen } from '@/components/app-screen';
import { activityWeeklyMinutes } from '@/domain/activities';
import { Activity } from '@/domain/types';
import { usePlannerStore } from '@/store/planner-store';
import { activityColors, radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

export default function ActivitiesScreen() {
  const c = useTheme();
  const hydrated = usePlannerStore((s) => s.hydrated);
  const activities = usePlannerStore((s) => s.activities);
  const addActivity = usePlannerStore((s) => s.addActivity);
  const removeActivity = usePlannerStore((s) => s.removeActivity);

  const [name, setName] = useState('');
  const [hours, setHours] = useState('3');
  const [color, setColor] = useState<(typeof activityColors)[number]>(activityColors[0]);

  const submit = () => {
    const trimmed = name.trim();
    const weeklyHours = Number(hours);
    if (!trimmed || !Number.isFinite(weeklyHours) || weeklyHours <= 0) return;
    const activity: Omit<Activity, 'id'> = {
      name: trimmed,
      color,
      priority: 2,
      weeklyMinutes: Math.round(weeklyHours * 60),
      minBlockMinutes: 30,
      maxBlockMinutes: 120,
      subActivities: [],
    };
    addActivity(activity);
    setName('');
    setHours('3');
  };

  if (!hydrated) {
    return <AppScreen title="Activities" subtitle="Loading…" />;
  }

  return (
    <AppScreen title="Activities" subtitle="What you want to fit around work. Weekly hours, not a timetable.">
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.label, { color: c.textMuted }]}>New activity</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Gym, job hunt, chores…"
          placeholderTextColor={c.textMuted}
          style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.background }]}
        />
        <Text style={[styles.label, { color: c.textMuted }]}>Hours per week</Text>
        <TextInput
          value={hours}
          onChangeText={setHours}
          keyboardType="decimal-pad"
          style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.background }]}
        />
        <View style={styles.colors}>
          {activityColors.map((swatch) => (
            <Pressable
              key={swatch}
              onPress={() => setColor(swatch)}
              style={[
                styles.swatch,
                { backgroundColor: swatch, borderColor: color === swatch ? c.text : 'transparent' },
              ]}
            />
          ))}
        </View>
        <Pressable
          onPress={submit}
          style={[styles.addBtn, { backgroundColor: c.primary, opacity: name.trim() ? 1 : 0.5 }]}>
          <Text style={styles.addLabel}>Add activity</Text>
        </Pressable>
      </View>

      {activities.length === 0 ? (
        <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
          <Text style={{ color: c.textMuted, fontSize: 16, lineHeight: 24 }}>
            Nothing here yet. Add the things you want time for; the planner will place them in free windows
            once your week’s shifts are in.
          </Text>
        </View>
      ) : (
        activities.map((activity) => {
          const mins = activityWeeklyMinutes(activity);
          return (
            <View key={activity.id} style={[styles.card, styles.row, { backgroundColor: c.surface, borderColor: c.border }]}>
              <View style={[styles.dot, { backgroundColor: activity.color }]} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.activityName, { color: c.text }]}>{activity.name}</Text>
                <Text style={{ color: c.textMuted }}>
                  {(mins / 60).toFixed(mins % 60 ? 1 : 0)} h / week
                  {activity.subActivities.length
                    ? ` · ${activity.subActivities.length} sub-activities`
                    : ''}
                </Text>
              </View>
              <Pressable onPress={() => removeActivity(activity.id)} hitSlop={8}>
                <Text style={{ color: c.textMuted }}>Remove</Text>
              </Pressable>
            </View>
          );
        })
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.lg, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  label: { fontSize: 13, fontWeight: '600', letterSpacing: 0.3, textTransform: 'uppercase' },
  input: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 16,
  },
  colors: { flexDirection: 'row', gap: spacing.sm, marginVertical: spacing.xs },
  swatch: { width: 28, height: 28, borderRadius: 14, borderWidth: 2 },
  addBtn: { borderRadius: radius.md, alignItems: 'center', paddingVertical: spacing.md, marginTop: spacing.xs },
  addLabel: { color: '#1C1F1E', fontWeight: '600' },
  dot: { width: 12, height: 12, borderRadius: 6 },
  activityName: { fontSize: 17, fontWeight: '600' },
});
