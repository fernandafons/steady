import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { radius, spacing } from '@/theme/tokens';
import { useTheme } from '@/theme/use-theme';

interface Props {
  title: string;
  subtitle: string;
  children?: React.ReactNode;
}

/** Temporary calm shell for screens that are not built yet. */
export function PlaceholderScreen({ title, subtitle, children }: Props) {
  const c = useTheme();
  return (
    <ScrollView
      style={{ backgroundColor: c.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={styles.content}>
      <Text style={[styles.title, { color: c.text }]}>{title}</Text>
      <View style={[styles.card, { backgroundColor: c.surface, borderColor: c.border }]}>
        <Text style={[styles.subtitle, { color: c.textMuted }]}>{subtitle}</Text>
        {children}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 32, fontWeight: '600', fontFamily: 'ui-rounded' },
  card: { borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: spacing.lg, gap: spacing.sm },
  subtitle: { fontSize: 16, lineHeight: 24 },
});
