import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Animated, Easing, LayoutChangeEvent, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { BorderRadius, Colors, Spacing } from "../constants/theme";

export interface ActionSheetAction {
  label: string;
  /** Sits to the left of the label. Typed off the glyph map so a bad name is a compile error. */
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  /** Renders the icon and label in Colors.error. */
  isDestructive?: boolean;
}

interface ActionSheetProps {
  visible: boolean;
  /** Optional heading - the exercise the actions apply to. */
  title?: string;
  actions: ActionSheetAction[];
  /** Called for every dismissal: an action, Cancel, the backdrop, or Android back. */
  onClose: () => void;
}

const ANIMATION_IN_MS = 220;
const ANIMATION_OUT_MS = 180;

// Used only for the first frame of the very first open, before onLayout has
// reported the real height. The sheet is anchored to the bottom, so translating
// it down by MORE than its height is still just "off screen" - this only has to
// be an over-estimate. A title, three rows, Cancel and the home-indicator inset
// come to roughly 340pt on a notched device. Raise it if the sheet grows, or the
// first open will flash a sliver of the sheet already on screen.
const UNMEASURED_OFFSET = 400;

/**
 * A full-bleed bottom sheet of labelled, icon-led actions.
 *
 * Replaces ActionSheetIOS, which cannot render icons and does not exist on
 * Android. Being plain JS it also means the menu is no longer iOS-only.
 *
 * Deliberately edge-to-edge (no side margins, top corners rounded only): a
 * bottom radius on a full-width sheet leaves black slivers beside the home
 * indicator. Cancel lives in the same card, split off by a thick spacer rather
 * than a hairline so it reads as a separate group instead of a fourth action.
 *
 * Uses React Native's own Pressable, never react-native-gesture-handler's: RNGH
 * inside an RN Modal needs its own GestureHandlerRootView to receive touches,
 * and there is nothing here that needs a real gesture.
 */
export function ActionSheet({ visible, title, actions, onClose }: ActionSheetProps) {
  const insets = useSafeAreaInsets();
  const progress = useRef(new Animated.Value(0)).current;
  // Mount is held past `visible` going false so the sheet can animate out
  // before it's torn down.
  const [isMounted, setIsMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(0);
  // The chosen action, run only once the sheet is fully off screen. iOS
  // swallows an Alert presented while a Modal is still dismissing, and
  // "Generate Warm-up Sets" opens exactly such an Alert - fired inline it would
  // look like the button did nothing at all.
  const pendingAction = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (visible) {
      // Cleared on the way in, not just on the way out: an out-animation
      // interrupted by a re-open never reaches its completion callback, which
      // would otherwise leave a stale action queued to fire on the next close.
      pendingAction.current = null;
      setIsMounted(true);
      Animated.timing(progress, {
        toValue: 1,
        duration: ANIMATION_IN_MS,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(progress, {
      toValue: 0,
      duration: ANIMATION_OUT_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      // Interrupted by a re-open - leave it mounted and let the new animation win.
      if (!finished) return;
      setIsMounted(false);

      // Unmount and the ref clear stay OUTSIDE the try: if the action throws,
      // the sheet must still come down and the queue must still be emptied,
      // or the failed action would fire again on the next close.
      const action = pendingAction.current;
      pendingAction.current = null;

      try {
        action?.();
      } catch (error) {
        // This runs inside the animation driver's completion callback, not in
        // React's render path - nothing here is covered by an error boundary,
        // so an exception would otherwise vanish and the sheet would simply
        // look like it did nothing. Native and routing failures land here.
        console.error('Action sheet action failed:', error);
      }
    });
  }, [visible, progress]);

  // The sheet outlives `visible` by one animation, but the caller drops its
  // selection the instant it asks to close - so by then `title` and `actions`
  // are already empty. Rendering that would collapse the sheet to a bare strip
  // halfway through the slide down (and re-measure its height with it). Hold
  // the last real content until it's off screen.
  const retained = useRef({ title, actions });
  if (visible) {
    retained.current = { title, actions };
  }
  const content = visible ? { title, actions } : retained.current;

  const onSheetLayout = (event: LayoutChangeEvent) => {
    setSheetHeight(event.nativeEvent.layout.height);
  };

  const handleActionPress = (action: ActionSheetAction) => {
    pendingAction.current = action.onPress;
    onClose();
  };

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [sheetHeight || UNMEASURED_OFFSET, 0],
  });

  return (
    <Modal
      transparent
      visible={isMounted}
      // The slide and the backdrop fade are driven here, so the two can run
      // together - Modal's own "slide" would drag the dimmed backdrop up with
      // the sheet instead of fading it in place.
      animationType="none"
      onRequestClose={onClose}
      // Lets the backdrop dim the status bar area on Android too.
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Animated.View style={[styles.backdrop, { opacity: progress }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Dismiss menu"
          />
        </Animated.View>

        <Animated.View
          onLayout={onSheetLayout}
          style={[
            styles.sheet,
            // Clears the home indicator without a hardcoded guess at its height.
            { paddingBottom: Math.max(insets.bottom, Spacing.md) },
            { transform: [{ translateY }] },
          ]}
        >
          {content.title ? (
            <View style={styles.titleRow}>
              <Text style={styles.title} numberOfLines={1}>{content.title}</Text>
            </View>
          ) : null}

          {content.actions.map((action, index) => (
            <Pressable
              key={action.label}
              onPress={() => handleActionPress(action)}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              style={({ pressed }) => [
                styles.action,
                // No separator above the first row - the title already divides it.
                index > 0 && styles.actionDivided,
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                name={action.icon}
                size={22}
                color={action.isDestructive ? Colors.error : Colors.text}
                style={styles.actionIcon}
              />
              <Text style={[styles.actionLabel, action.isDestructive && styles.destructiveLabel]}>
                {action.label}
              </Text>
            </Pressable>
          ))}

          <View style={styles.groupSpacer} />

          {/* Centred rather than left-aligned: it's the only row without an
              icon, so aligning it left would leave the label hanging in the
              icon column. Centring makes it read as its own group. */}
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            style={({ pressed }) => [styles.action, styles.cancelAction, pressed && styles.pressed]}
          >
            <Text style={styles.cancelLabel}>Cancel</Text>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    // Anchors the sheet to the bottom edge.
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  sheet: {
    // Full-bleed: no horizontal margin, and only the top corners are rounded.
    backgroundColor: Colors.card,
    borderTopLeftRadius: BorderRadius.lg,
    borderTopRightRadius: BorderRadius.lg,
    overflow: 'hidden',
  },
  titleRow: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  title: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    // Comfortably past the 44pt minimum target.
    minHeight: 56,
  },
  actionDivided: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  actionIcon: {
    width: 28,
    marginRight: Spacing.sm,
  },
  actionLabel: {
    color: Colors.text,
    fontSize: 17,
    // Without this a long label pushes past the sheet instead of wrapping.
    flexShrink: 1,
  },
  destructiveLabel: {
    color: Colors.error,
  },
  // Thicker and in the page colour, so Cancel reads as a separate group rather
  // than a fourth action.
  groupSpacer: {
    height: Spacing.sm,
    backgroundColor: Colors.background,
  },
  cancelAction: {
    justifyContent: 'center',
  },
  cancelLabel: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '600',
  },
  pressed: {
    backgroundColor: Colors.border,
  },
});
