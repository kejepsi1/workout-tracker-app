import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, StyleProp, StyleSheet, Text, TextStyle } from "react-native";
import { Colors, Exercise, Spacing } from "../constants/theme";

interface ExerciseNameLinkProps {
  /** Undefined when the id no longer resolves - renders as plain text. */
  exercise?: Exercise;
  /** Typography only (fontSize / fontWeight). Layout and colour are owned here. */
  style?: StyleProp<TextStyle>;
  /** Match the chevron to the surrounding type size. */
  iconSize?: number;
}

/**
 * An exercise name that drills down into /exercises/[id] for its instructions,
 * personal bests and full history.
 *
 * Used anywhere an exercise is named in a workout, plan or session. The tint
 * plus trailing chevron are the affordance - `workout/[id].tsx` already drew
 * its names in the primary colour, so colour alone wouldn't read as tappable
 * there.
 *
 * Callers pass typography only. This component owns its own layout (row,
 * shrink, hit target) because the name now sits inside a Pressable next to an
 * icon rather than being a bare block-level Text.
 */
export function ExerciseNameLink({ exercise, style, iconSize = 16 }: ExerciseNameLinkProps) {
  const router = useRouter();
  const name = exercise?.name || 'Exercise';

  // A session or plan can hold an exerciseId the library no longer has (the
  // dataset gets trimmed over time). There's nothing to drill into, so show
  // the name without pretending it's a link to a "not found" screen.
  if (!exercise) {
    return (
      <Text style={[styles.name, style]} numberOfLines={2}>
        {name}
      </Text>
    );
  }

  return (
    <Pressable
      // push(), not replace/back: this is a drill-down, and the workout, plan
      // or session underneath has to stay on the stack to swipe back to.
      onPress={() => router.push({ pathname: '/exercises/[id]', params: { id: exercise.id } })}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      accessibilityRole="link"
      accessibilityLabel={name}
      accessibilityHint="Opens exercise details and history"
      style={({ pressed }) => [styles.pressable, pressed && styles.pressed]}
    >
      {/* Caller typography first, link tint last - the tint always wins, since
          every call site's title style carries a colour of its own. */}
      <Text style={[styles.name, style, styles.linkText]} numberOfLines={2}>
        {name}
      </Text>
      <Ionicons name="chevron-forward" size={iconSize} color={Colors.primary} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressable: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    // RN defaults flexShrink to 0 (unlike web), so without this a long name
    // ("Intermediate Hip Flexor and Quad Stretch") pushes the trash icon off
    // the end of the row it shares.
    flexShrink: 1,
    marginRight: Spacing.sm,
    // Bumps the tap target towards the 44pt iOS minimum, together with hitSlop.
    paddingVertical: 4,
  },
  pressed: {
    opacity: 0.6,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.text,
    flexShrink: 1,
  },
  linkText: {
    color: Colors.primary,
  },
});
