import { Ionicons } from "@expo/vector-icons";
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from "react-native";
import { BorderRadius, Colors, Spacing } from "../constants/theme";

export type ButtonVariant = 'primary' | 'secondary' | 'danger';
export type ButtonSize = 'regular' | 'compact';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  /** `compact` is for buttons sharing a header row; it keeps the 44pt target. */
  size?: ButtonSize;
  disabled?: boolean;
  /** Swaps the label for a spinner and blocks presses. */
  isLoading?: boolean;
  /** Optional leading Ionicons glyph. */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Layout only (margins, alignSelf, flex) - never colours or padding. */
  style?: StyleProp<ViewStyle>;
}

// Per variant: container styling, label colour, and the tint for the spinner
// and icon so all three always agree.
const VARIANT_CONTAINERS: Record<ButtonVariant, ViewStyle> = {
  primary: {
    backgroundColor: Colors.primary,
  },
  secondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  danger: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: Colors.error,
  },
};

const VARIANT_FOREGROUNDS: Record<ButtonVariant, string> = {
  // Reads against the neon fill; the palette's text colour would not.
  primary: Colors.background,
  secondary: Colors.text,
  danger: Colors.error,
};

/**
 * The app's one button.
 *
 * Replaces the bespoke Pressable/TouchableOpacity blocks that had each drifted
 * to their own padding and radius. Every instance is guaranteed a 44pt minimum
 * touch target, centred content, and consistent press feedback.
 *
 * `danger` is outlined rather than filled: the app's destructive actions
 * (Discard, Delete Plan, Delete Workout) have always been red-on-transparent,
 * and a solid red fill next to the neon Finish button reads as an alert.
 */
export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'regular',
  disabled = false,
  isLoading = false,
  icon,
  style,
}: ButtonProps) {
  // A button mid-request must not fire again, so loading implies disabled.
  const isInactive = disabled || isLoading;
  const foreground = VARIANT_FOREGROUNDS[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isInactive, busy: isLoading }}
      style={({ pressed }) => [
        styles.base,
        size === 'compact' ? styles.compact : styles.regular,
        VARIANT_CONTAINERS[variant],
        // Only one opacity ever applies - a disabled button can't also be
        // pressed, so the two can never stack into invisibility.
        isInactive ? styles.inactive : pressed && styles.pressed,
        style,
      ]}
    >
      {isLoading ? (
        // Same size as the label's line height, so swapping them can't change
        // the button's height and shift the layout around it.
        <ActivityIndicator size="small" color={foreground} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={18} color={foreground} /> : null}
          <Text style={[styles.label, { color: foreground }]} numberOfLines={1}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    borderRadius: BorderRadius.md,
    // iOS HIG minimum touch target.
    minHeight: 44,
    minWidth: 44,
  },
  regular: {
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
  },
  compact: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  pressed: {
    opacity: 0.7,
  },
  inactive: {
    opacity: 0.4,
  },
  label: {
    fontSize: 17,
    fontWeight: 'bold',
    textAlign: 'center',
    // Matches ActivityIndicator's 20pt "small" box exactly, so the button is
    // the same height loading or not.
    lineHeight: 20,
  },
});
