import { Ionicons } from "@expo/vector-icons";
import { ReactNode } from "react";
import { LayoutChangeEvent, StyleSheet, TouchableOpacity, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import { BorderRadius, Colors, Spacing } from "../constants/theme";

// Comfortably past the 44pt minimum target, and wide enough that the icon isn't
// hard against the screen edge once the row is fully open.
const ACTION_WIDTH = 72;

interface SwipeableSetRowProps {
  /** Removes this set. Fires on a tap of the revealed block, never on the swipe itself. */
  onDelete: () => void;
  /**
   * Forwarded to the row's outermost element so `useFocusScroll`'s measureRow
   * keeps measuring a `y` relative to the exercise block.
   */
  onLayout?: (event: LayoutChangeEvent) => void;
  /** The set's cells: index, its <SetValueInput /> columns and the checkmark. */
  children: ReactNode;
}

/**
 * A single set row in the active workout, swipeable left to reveal Delete.
 *
 * Deleting is deliberately a *two-step* action - swipe to reveal, then tap the
 * red block. Wiring it to `onSwipeableOpen` instead would destroy logged sets on
 * a stray horizontal drag, and this screen is a vertical ScrollView full of
 * numeric inputs where stray drags are routine. There's no undo, so the reveal
 * is the confirmation (which is why there's no Alert on top of it - the app
 * reserves those for removing a whole exercise or session).
 *
 * The row owns its own layout and, unlike the rest of this screen, an opaque
 * background: it slides *over* the red block, and a transparent row would let
 * red show through the gaps between the input columns.
 */
export function SwipeableSetRow({ onDelete, onLayout, children }: SwipeableSetRowProps) {
  // Swipeable renders this into an absolutely-filled, row-reverse container, so
  // the block stretches to the row's exact height on its own - no measuring.
  const renderRightActions = () => (
    <TouchableOpacity
      style={styles.deleteAction}
      onPress={onDelete}
      accessibilityRole="button"
      accessibilityLabel="Delete set"
    >
      <Ionicons name="trash" size={22} color={Colors.text} />
    </TouchableOpacity>
  );

  return (
    // The spacing between rows lives out here rather than on the row itself:
    // inside Swipeable it would be part of the swiped area, and the red block
    // would bleed Spacing.sm below every row.
    <View style={styles.container} onLayout={onLayout}>
      <Swipeable
        renderRightActions={renderRightActions}
        friction={2}
        // The block is a button, not a preview - letting the row drag past it
        // would expose background behind the thing you're meant to tap.
        overshootRight={false}
      >
        <View style={styles.row}>{children}</View>
      </Swipeable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    // Opaque so the red action block can't show through between the columns.
    backgroundColor: Colors.background,
  },
  deleteAction: {
    width: ACTION_WIDTH,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.error,
    borderRadius: BorderRadius.sm,
  },
});
