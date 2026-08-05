import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { Stack } from "expo-router";
import { ReactNode, useState } from "react";
import { Alert, Pressable, ScrollView, Share, StyleSheet, Switch, Text, View } from "react-native";
import { Button } from "../components/Button";
import { DevMenuModal } from "../components/DevMenuModal";
import { BorderRadius, Colors, Spacing } from "../constants/theme";
import { useAuth } from "../hooks/use-auth";
import { REST_DURATION_OPTIONS, useSettings, WEIGHT_UNIT_OPTIONS } from "../hooks/use-settings";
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

// Coarse on purpose: this is a reassurance indicator, not a clock. It
// recomputes when `lastSyncedAt` changes or the screen remounts - it does not
// tick on its own.
const formatLastSynced = (iso: string) => {
  const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);

  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min${minutes === 1 ? '' : 's'} ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
};

// Read from app.json rather than hardcoded, so it can't drift from the build.
const APP_VERSION = `App v${Constants.expoConfig?.version ?? '1.0'}`;

/** How long the version string has to be held to reveal the Developer Menu. */
const DEV_MENU_HOLD_MS = 2000;

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

export default function SettingsScreen() {
  const { settings, updateSettings } = useSettings();
  const { plans, sessions, lastSyncedAt } = useWorkout();
  const { user, signOut } = useAuth();
  const [isDevMenuVisible, setIsDevMenuVisible] = useState(false);

  // Confirmed like every other destructive action here - and worth confirming
  // even though nothing is lost: training data lives in its own AsyncStorage
  // key and survives the session being cleared.
  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Your plans and history stay on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => signOut() },
    ]);
  };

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

      {/* A display preference, not a data migration - which is what the footer
          is there to promise. Every weight stays stored in kg, so switching
          back and forth is free and nothing already logged is rewritten. */}
      <Section
        title="Units"
        footer="Changes how weights are shown and typed everywhere. Your logged history isn't altered - it's just converted for display."
      >
        <Row label="Weight Unit" isLast>
          <View style={styles.segmented}>
            {WEIGHT_UNIT_OPTIONS.map(unit => {
              const isSelected = settings.weightUnit === unit;
              return (
                <Pressable
                  key={unit}
                  onPress={() => updateSettings({ weightUnit: unit })}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={unit === 'kg' ? 'Kilograms' : 'Pounds'}
                  style={[styles.segment, styles.unitSegment, isSelected && styles.segmentSelected]}
                >
                  <Text style={[styles.segmentText, isSelected && styles.segmentTextSelected]}>
                    {unit}
                  </Text>
                </Pressable>
              );
            })}
          </View>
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

      {user ? (
        // The footer sits directly under the account card, which is where the
        // sync indicator belongs - it describes the account, not the app.
        <Section
          title="Account"
          footer={`Last synced: ${lastSyncedAt ? formatLastSynced(lastSyncedAt) : 'Never'}`}
        >
          <Row
            label={user.name}
            description={user.email || `Signed in with ${user.provider === 'apple' ? 'Apple' : 'Google'}`}
            isLast
          >
            <Ionicons
              name={user.provider === 'apple' ? 'logo-apple' : 'logo-google'}
              size={22}
              color={Colors.textSecondary}
            />
          </Row>
        </Section>
      ) : null}

      {/* Outside the card: it is an action, not a list row. Caller passes
          layout only - the Button owns its fill, padding and radius. */}
      <Button title="Sign Out" variant="danger" onPress={handleSignOut} style={styles.signOut} />

      {/* Hidden trigger for the Developer Menu: a two-second hold on the
          version string. Deliberately has no accessibilityRole and no press
          feedback - it must read as a caption, not as a control. hitSlop
          rather than a box, per the rule that inline text isn't a Button.

          Both the trigger and the modal are gated on __DEV__, which Expo Go
          sets true and a release build sets false, so none of this ships. Drop
          the two guards if it's ever wanted in a TestFlight build. */}
      <Pressable
        onLongPress={__DEV__ ? () => setIsDevMenuVisible(visible => !visible) : undefined}
        delayLongPress={DEV_MENU_HOLD_MS}
        hitSlop={Spacing.md}
      >
        <Text style={styles.version}>{APP_VERSION}</Text>
      </Pressable>

      {__DEV__ ? (
        <DevMenuModal visible={isDevMenuVisible} onClose={() => setIsDevMenuVisible(false)} />
      ) : null}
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
  signOut: {
    marginBottom: Spacing.md,
  },
  version: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: Spacing.sm,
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
  // Two short labels ("kg"/"lbs") would otherwise render as a control barely
  // wider than the word - this keeps it the same visual weight as the
  // four-option rest-duration segmented above it.
  unitSegment: {
    minWidth: 56,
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
