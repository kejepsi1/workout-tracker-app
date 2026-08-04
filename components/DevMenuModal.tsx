import { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BorderRadius, Colors, Spacing } from "../constants/theme";
import { useAuth } from "../hooks/use-auth";
import { useWorkout } from "../hooks/use-workout";
import { resetMockCloud } from "../services/cloud-sync";
import { generateMockSessions } from "../utils/mock-data";
import { Button } from "./Button";

/**
 * Hidden developer menu, for testing flows that are otherwise slow or
 * impossible to reach by hand: an empty install, a full history, a first sync.
 *
 * Reached by a long press on the version string at the bottom of Settings, and
 * mounted only under `__DEV__` - see app/settings.tsx. Every action here is
 * destructive or fabricates data, so none of it may be reachable in a release
 * build.
 *
 * The four actions are deliberately orthogonal: wiping local data does not
 * touch the cloud, and neither wiping nor injecting triggers a sync. That
 * separation is what makes the sync paths testable - see the comment on
 * `wipeLocalData` in hooks/use-workout.tsx.
 */

const MOCK_SESSION_COUNT = 10;

type DevActionId = 'wipe' | 'inject' | 'sync' | 'resetCloud';

interface DevMenuModalProps {
  visible: boolean;
  onClose: () => void;
}

// A labelled action: the Button owns its own fill and padding, the caption
// under it carries the detail that would otherwise truncate in the label.
function Action({ title, description, onPress, variant = 'secondary', disabled, isLoading }: {
  title: string;
  description: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  isLoading?: boolean;
}) {
  return (
    <View style={styles.action}>
      <Button
        title={title}
        variant={variant}
        onPress={onPress}
        disabled={disabled}
        isLoading={isLoading}
      />
      <Text style={styles.actionDescription}>{description}</Text>
    </View>
  );
}

export function DevMenuModal({ visible, onClose }: DevMenuModalProps) {
  const { exercises, plans, sessions, syncData, wipeLocalData, injectSessions } = useWorkout();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  // Which action is in flight, if any. A single value rather than a flag per
  // action: they all mutate the same data, so running two at once is never
  // something we want to allow.
  const [busyAction, setBusyAction] = useState<DevActionId | null>(null);

  const run = async (id: DevActionId, task: () => Promise<void> | void) => {
    setBusyAction(id);
    try {
      await task();
    } catch (e) {
      console.error(`[dev-menu] ${id} failed`, e);
      Alert.alert('Action Failed', 'See the Metro logs for details.');
    } finally {
      setBusyAction(null);
    }
  };

  // Confirmed the same way Settings confirms Sign Out - house style for
  // anything that throws data away, even data that was never real.
  const confirm = (title: string, message: string, onConfirm: () => void) => {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Continue', style: 'destructive', onPress: onConfirm },
    ]);
  };

  const handleWipe = () => {
    confirm(
      'Wipe Local Data',
      'Deletes every plan and session on this device. The cloud copy is left alone, so signing out and back in restores it.',
      () => void run('wipe', wipeLocalData)
    );
  };

  const handleInject = () => {
    void run('inject', () => injectSessions(generateMockSessions(exercises, MOCK_SESSION_COUNT)));
  };

  const handleSync = () => {
    void run('sync', syncData);
  };

  const handleResetCloud = () => {
    confirm(
      'Reset Mock Cloud',
      'Deletes the fake remote record for every account. Local data is left alone. The next sign-in behaves like a first sync.',
      () => void run('resetCloud', resetMockCloud)
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
      // Announced plainly - the menu is hidden by its trigger, not by being
      // invisible to assistive tech once it is open.
      accessibilityViewIsModal
    >
      <View style={styles.backdrop}>
        <Pressable
          style={styles.backdropFill}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Close developer menu"
        />

        {/* Bottom-anchored, so it insets itself off the home indicator rather
            than a guessed constant. */}
        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
          <Text style={styles.title}>Developer Menu</Text>
          <Text style={styles.subtitle}>
            {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'} · {plans.length}{' '}
            {plans.length === 1 ? 'plan' : 'plans'} · {user ? `signed in as ${user.name}` : 'signed out'}
          </Text>

          <ScrollView style={styles.list} contentContainerStyle={styles.listContent}>
            <Action
              title="Clear AsyncStorage"
              description="Wipe local data: removes every plan and session stored on this device."
              variant="danger"
              onPress={handleWipe}
              disabled={busyAction !== null}
              isLoading={busyAction === 'wipe'}
            />

            <Action
              title={`Inject ${MOCK_SESSION_COUNT} Mock Sessions`}
              description="Adds generated history spread over the last 30 days, using real exercises from the library."
              onPress={handleInject}
              disabled={exercises.length === 0 || busyAction !== null}
              isLoading={busyAction === 'inject'}
            />

            <Action
              title="Force Cloud Sync"
              description={user
                ? 'Pushes the current plans and sessions to the mock cloud now.'
                : 'Unavailable while signed out - a push needs an account to file the backup under.'}
              onPress={handleSync}
              // Rather than letting it look like it worked: syncData() returns
              // immediately and silently when there is no signed-in user.
              disabled={!user || busyAction !== null}
              isLoading={busyAction === 'sync'}
            />

            <Action
              title="Reset Mock Cloud"
              description="Wipe remote: clears the fake backup for every account so a first sync can be replayed."
              variant="danger"
              onPress={handleResetCloud}
              disabled={busyAction !== null}
              isLoading={busyAction === 'resetCloud'}
            />
          </ScrollView>

          <Button title="Close" variant="secondary" onPress={onClose} disabled={busyAction !== null} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  backdropFill: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    borderTopWidth: 1,
    borderColor: Colors.border,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    // Keeps the sheet off the status bar on small screens while still letting
    // it shrink to its content when the list is short.
    maxHeight: '80%',
  },
  title: {
    color: Colors.text,
    fontSize: 22,
    fontWeight: 'bold',
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: Spacing.xs,
  },
  list: {
    // RN defaults `flexShrink` to 0, which would let the list measure to its
    // full content height and push the Close button out past the capped sheet
    // on a short screen. Shrinking instead means the list scrolls and Close
    // stays pinned. It still must not grow - a short list hugs its content.
    flexShrink: 1,
    flexGrow: 0,
    marginTop: Spacing.lg,
  },
  listContent: {
    paddingBottom: Spacing.sm,
  },
  action: {
    marginBottom: Spacing.lg,
  },
  actionDescription: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 17,
    marginTop: Spacing.sm,
    marginHorizontal: Spacing.xs,
  },
});
