import { useCallback, useEffect, useRef } from "react";
import { LayoutChangeEvent, ScrollView } from "react-native";
import { Spacing } from "../constants/theme";

// Focus fires while the keyboard is still opening, so the measurements this
// hook reads (chiefly the viewport height, which KeyboardAvoidingView is busy
// shrinking) haven't settled yet. It also gives the scroll the last word over
// any built-in "reveal the focused input" adjustment. Untested against a real
// iOS keyboard - if the exercise header still doesn't show up on focus, this is
// the knob to turn.
const FOCUS_SCROLL_DELAY_MS = 150;

interface Measured {
  y: number;
  height: number;
}

/**
 * Scrolls a focused input's whole *block* into view instead of just the input.
 *
 * Focusing a set input normally snaps the ScrollView to that one row, which on
 * this screen scrolls the exercise's name straight off the top - you end up
 * typing numbers with no idea which lift they belong to. This measures each
 * block and each row as they lay out, then on focus scrolls so the block starts
 * at the top of the viewport.
 *
 * Blocks taller than the space left above the keyboard are the exception: there
 * the block top and the focused row can't both be on screen, so the row wins
 * (scrolling to the header would hide the very field being typed into).
 *
 * Positions are refs, not state: onLayout fires on every relayout - including
 * when the keyboard shrinks the ScrollView - and none of it should re-render.
 */
export function useFocusScroll(margin: number = Spacing.md) {
  const scrollRef = useRef<ScrollView>(null);
  // Height of the ScrollView itself, so it shrinks along with the keyboard.
  const viewportHeight = useRef(0);
  const blocks = useRef<Record<string, Measured>>({});
  const rows = useRef<Record<string, Measured>>({});
  const pendingScroll = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => {
    if (pendingScroll.current) clearTimeout(pendingScroll.current);
  }, []);

  const rowKey = (blockKey: string, rowIndex: number) => `${blockKey}:${rowIndex}`;

  const onViewportLayout = useCallback((event: LayoutChangeEvent) => {
    viewportHeight.current = event.nativeEvent.layout.height;
  }, []);

  // `y` is relative to the ScrollView's content, so it doubles as a scroll offset.
  const measureBlock = useCallback((blockKey: string) => (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    blocks.current[blockKey] = { y, height };
  }, []);

  // `y` here is relative to the *block*, not the content - add the block's own y.
  const measureRow = useCallback((blockKey: string, rowIndex: number) => (event: LayoutChangeEvent) => {
    const { y, height } = event.nativeEvent.layout;
    rows.current[rowKey(blockKey, rowIndex)] = { y, height };
  }, []);

  const scrollToRow = useCallback((blockKey: string, rowIndex: number) => {
    if (pendingScroll.current) clearTimeout(pendingScroll.current);

    // Measured inside the callback rather than now: on the first focus of a
    // session the keyboard is still on its way up, and viewportHeight only
    // reflects the shrunken ScrollView once it has settled.
    pendingScroll.current = setTimeout(() => {
      const block = blocks.current[blockKey];
      if (!block) return;

      // Where we'd like to be: the block's header just below the top edge.
      let target = block.y - margin;

      // Where we have to be at minimum for the focused row to stay visible.
      // Only bites when the block is taller than the room above the keyboard.
      const row = rows.current[rowKey(blockKey, rowIndex)];
      if (row && viewportHeight.current > 0) {
        const rowBottom = block.y + row.y + row.height + margin;
        target = Math.max(target, rowBottom - viewportHeight.current);
      }

      scrollRef.current?.scrollTo({ y: Math.max(0, target), animated: true });
    }, FOCUS_SCROLL_DELAY_MS);
  }, [margin]);

  return { scrollRef, onViewportLayout, measureBlock, measureRow, scrollToRow };
}
