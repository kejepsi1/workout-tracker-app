import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BorderRadius, Colors, Spacing } from "../constants/theme";

interface RestTimerBarProps {
  timeLeft: number;
  isActive: boolean;
  onSkip: () => void;
}

const formatRest = (totalSeconds: number) => {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Sticky banner counting down the rest between sets. Renders nothing at all
 * when no rest is running, so it can be mounted unconditionally.
 */
export function RestTimerBar({ timeLeft, isActive, onSkip }: RestTimerBarProps) {
  const insets = useSafeAreaInsets();

  if (!isActive) return null;

  return (
    // Sits clear of the home indicator rather than at a fixed offset.
    <View style={[styles.container, { bottom: insets.bottom + Spacing.md }]}>
      <Ionicons name="timer-outline" size={22} color={Colors.primary} />

      <View style={styles.labelGroup}>
        <Text style={styles.label}>Rest</Text>
        <Text style={styles.time}>{formatRest(timeLeft)}</Text>
      </View>

      <Pressable
        onPress={onSkip}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="button"
        accessibilityLabel="Skip rest"
        style={({ pressed }) => [styles.skipButton, pressed && styles.skipButtonPressed]}
      >
        <Text style={styles.skipText}>Skip</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: Spacing.md,
    right: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.primary,
  },
  labelGroup: {
    flex: 1,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  time: {
    color: Colors.primary,
    fontSize: 28,
    fontWeight: 'bold',
    // Stops the banner jittering as the digits change.
    fontVariant: ['tabular-nums'],
  },
  skipButton: {
    // 44pt minimum tap target on its own, before hitSlop widens it further.
    minWidth: 72,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.primary,
  },
  skipButtonPressed: {
    opacity: 0.7,
  },
  skipText: {
    color: Colors.background,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
