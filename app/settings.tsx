import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { ReactNode } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";
import { BorderRadius, Colors, Spacing } from "../constants/theme";
import { REST_DURATION_OPTIONS, useSettings } from "../hooks/use-settings";
import { useWorkout } from "../hooks/use-workout";

// Grouped iOS-style list section: an uppercase caption over a rounded card.
function Section({ title, footer, children }: { title: string; footer?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
      {footer ? <Text style={styles.sectionFooter}>{footer}</Text> : null}
    </View>
  );
}

function Row({ label, description, children, isLast, dimmed }: {
  label: string;
  description?: string;
  children: ReactNode;
  isLast?: boolean;
  dimmed?: boolean;
}) {
  return (
    <View style={[styles.row, !isLast && styles.rowDivider, dimmed && styles.rowDimmed]}>
      <View style={styles.rowLabelGroup}>
        <Text style={styles.rowLabel}>{label}</Text>
        {description ? <Text style={styles.rowDescription}>{description}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
  const { plans, sessions } = useWorkout();

  // Everything lives in AsyncStorage on this device only, so this share sheet
  // is the single way a user's training history can survive a lost phone.
  const handleExport = async () => {
    try {
      const payload = {
        exportedAt: new Date().toISOString(),
        version: 1,
        plans,
        sessions,
      };
      await Share.share({
        title: 'Workout Tracker Backup',
        message: JSON.stringify(payload, null, 2),
      });
    } catch (e) {
      Alert.alert('Export Failed', 'Could not open the share sheet. Please try again.');
      console.error('Failed to export data', e);
    }
  };

  const restDisabled = !settings.isRestTimerEnabled;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Settings' }} />

      <Section title="Rest Timer">
        <Row label="Auto-Start Rest Timer" description="Begins a countdown when you tick off a set.">
          <Switch
            value={settings.isRestTimerEnabled}
            onValueChange={(value) => updateSettings({ isRestTimerEnabled: value })}
            trackColor={{ false: Colors.border, true: Colors.primary }}
            thumbColor={Colors.text}
          />
        </Row>

        <Row label="Rest Duration" dimmed={restDisabled}>
          <View style={styles.segmented}>
            {REST_DURATION_OPTIONS.map(seconds => {
              const isSelected = settings.restTimerDuration === seconds;
              return (
                <Pressable
                  key={seconds}
                  onPress={() => updateSettings({ restTimerDuration: seconds })}
                  disabled={restDisabled}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected, disabled: restDisabled }}
                  accessibilityLabel={`Rest ${formatDuration(seconds)}`}
                  style={[styles.segment, isSelected && styles.segmentSelected]}
                >
                  <Text style={[styles.segmentText, isSelected && styles.segmentTextSelected]}>
                    {formatDuration(seconds)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Row>

        <Row
          label="Vibrate When Finished"
          description="Buzz the phone as the countdown hits zero."
          dimmed={restDisabled}
          isLast
        >
          <Switch
            value={settings.vibrateOnRestComplete}
            onValueChange={(value) => updateSettings({ vibrateOnRestComplete: value })}
            disabled={restDisabled}
            trackColor={{ false: Colors.border, true: Colors.primary }}
            thumbColor={Colors.text}
          />
        </Row>
      </Section>

      <Section
        title="Workout"
        footer="When off, new sets start empty. Targets you set in a Training Plan are always applied either way."
      >
        <Row
          label="Pre-fill Sets from History"
          description="Suggest last session's weight and reps in grey."
          isLast
        >
          <Switch
            value={settings.autoFillFromHistory}
            onValueChange={(value) => updateSettings({ autoFillFromHistory: value })}
            trackColor={{ false: Colors.border, true: Colors.primary }}
            thumbColor={Colors.text}
          />
        </Row>
      </Section>

      <Section
        title="Data"
        footer={`Everything is stored on this device only. ${sessions.length} ${sessions.length === 1 ? 'session' : 'sessions'} and ${plans.length} ${plans.length === 1 ? 'plan' : 'plans'} would be included.`}
      >
        <Pressable
          onPress={handleExport}
          accessibilityRole="button"
          accessibilityLabel="Export workout data"
          style={({ pressed }) => [styles.row, styles.actionRow, pressed && styles.rowPressed]}
        >
          <View style={styles.rowLabelGroup}>
            <Text style={styles.actionLabel}>Export Data</Text>
            <Text style={styles.rowDescription}>Save a JSON backup of your plans and history.</Text>
          </View>
          <Ionicons name="share-outline" size={22} color={Colors.primary} />
        </Pressable>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  sectionFooter: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.sm,
    marginLeft: Spacing.xs,
    lineHeight: 18,
  },
  card: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    // Keeps every row at the iOS minimum touch height.
    minHeight: 44,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  rowDimmed: {
    opacity: 0.4,
  },
  rowPressed: {
    opacity: 0.6,
  },
  actionRow: {
    minHeight: 56,
  },
  rowLabelGroup: {
    flex: 1,
  },
  rowLabel: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  actionLabel: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  rowDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 2,
    lineHeight: 17,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.background,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
  },
  segment: {
    minHeight: 36,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentSelected: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  segmentTextSelected: {
    color: Colors.background,
  },
});
