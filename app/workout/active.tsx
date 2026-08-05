import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Keyboard, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ActionSheet, ActionSheetAction } from "../../components/ActionSheet";
import { Button } from "../../components/Button";
import { ExerciseNameLink } from "../../components/ExerciseNameLink";
import { RestTimerBar } from "../../components/RestTimerBar";
import { SetValueInput } from "../../components/SetValueInput";
import { SwipeableSetRow } from "../../components/SwipeableSetRow";
import {
  getSetFieldLabels,
  getSetFields,
  pickSetFields,
  SET_FIELD_ALLOWS_DECIMAL,
  SetField,
  SetValues,
  supportsWarmupSets,
  toDisplaySetValue,
  toStorageSetValue,
} from "../../constants/exercise-fields";
import { isEmptySetValue } from "../../constants/set-values";
import { ActiveSetEntry, Colors, Exercise, PlanSet, SetEntry, Spacing } from "../../constants/theme";
import { WEIGHT_UNIT_SUFFIX } from "../../utils/unit-conversion";
import { generateWarmupSets } from "../../utils/warmup-calculator";
import { useFocusScroll } from "../../hooks/use-focus-scroll";
import { useRestTimer } from "../../hooks/use-rest-timer";
import { useSettings } from "../../hooks/use-settings";
import { useWorkout } from "../../hooks/use-workout";

export default function ActiveWorkout() {
  const router = useRouter();
  const {
    pendingExercises,
    saveSession,
    sessions,
    activeWorkout,
    setActiveWorkout,
    activePlanId,
    clearPending,
    pendingSwap,
    clearPendingSwap,
    exercises,
    plans
  } = useWorkout();
  
  const [elapsed, setElapsed] = useState(0);
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  // Sets are stored in kg and rendered in whichever unit the user picked, so
  // every value crossing into or out of a <SetValueInput /> below goes through
  // toDisplaySetValue / toStorageSetValue. Nothing in activeWorkout is ever
  // held in display units - that keeps handleFinish's saved session canonical
  // without it needing to know the preference exists.
  const weightUnit = settings.weightUnit;
  const setFieldLabels = getSetFieldLabels(weightUnit);
  // Focusing a set input pulls its whole exercise block into view rather than
  // letting the keyboard snap to the single row and hide the exercise's name.
  const {
    scrollRef,
    onViewportLayout,
    measureBlock,
    measureRow,
    scrollToRow,
  } = useFocusScroll();
  const {
    timeLeft: restTimeLeft,
    isActive: isResting,
    start: startRest,
    stop: stopRest,
  } = useRestTimer({ vibrateOnComplete: settings.vibrateOnRestComplete });
  const sessionExercises = activeWorkout?.exercises || [];
  
  // Which fields this exercise logs (weight/reps, duration/distance, ...) is
  // decided by its dataset category, not the coarse strength/cardio `type`.
  const fieldsFor = (exerciseId: string): SetField[] =>
    getSetFields(exercises.find(e => e.id === exerciseId)?.category);

  // Values are carried across as-is (including `undefined`) rather than being
  // coerced to 0 - an empty field must stay empty so it renders as "-".
  // `isSuggested` is only true once there's actually something to suggest.
  const asSuggestion = (values: SetValues) => ({
    ...values,
    isSuggested: Object.values(values).some(value => !isEmptySetValue(value)),
  });

  // Helper to find historical sets for a given exercise index-by-index.
  // Only the fields the exercise's category actually tracks are pulled through,
  // so a stretch suggests last session's hold time rather than a stale weight.
  const getSuggestedSet = (exerciseId: string, setIdx: number, currentSets: SetEntry[]) => {
    const fields = fieldsFor(exerciseId);

    // Opted out of pre-filling: hand back an empty set so every field renders
    // as "-". Plan targets are unaffected - buildSetsFromPlan only falls back
    // to this for the fields a plan doesn't prescribe.
    if (!settings.autoFillFromHistory) return asSuggestion({});

    // 1. Search workout history for the last occurrence of this exercise
    for (const session of sessions) {
      const pastExercise = session.exercises.find(e => e.exerciseId === exerciseId);
      if (pastExercise && pastExercise.sets[setIdx]) {
        return asSuggestion(pickSetFields(pastExercise.sets[setIdx], fields));
      }
    }

    // 2. Fallback: If no history exists, use the previous set in the current session
    const prevSet = currentSets[setIdx - 1];
    if (prevSet) {
      return asSuggestion(pickSetFields(prevSet, fields));
    }

    // 3. Absolute default - nothing to go on, leave the fields empty
    return asSuggestion({});
  };

  // Lays a plan's predefined sets out as `_isSuggested` placeholders: they render
  // greyed out and, like any untouched suggestion, get dropped on Finish unless
  // the user edits or ticks them off.
  //
  // A plan only overrides the fields it actually prescribes. Every target it
  // leaves empty falls back to the same history lookup an ad-hoc exercise gets,
  // so a plan that just says "Back Squats x 3 sets" opens pre-filled with last
  // session's numbers instead of a wall of zeroes. Sets are built up in order
  // because getSuggestedSet's second fallback reads the preceding set.
  const buildSetsFromPlan = (exerciseId: string, planSets: PlanSet[]): ActiveSetEntry[] => {
    const fields = fieldsFor(exerciseId);

    return planSets.reduce<ActiveSetEntry[]>((sets, planSet, setIdx) => {
      const suggestion = getSuggestedSet(exerciseId, setIdx, sets);
      const values = fields.reduce<SetValues>((acc, field) => {
        acc[field] = isEmptySetValue(planSet[field]) ? suggestion[field] : planSet[field];
        return acc;
      }, {});

      sets.push({
        id: Math.random().toString(36).substring(2, 9),
        ...values,
        isCompleted: false,
        _isSuggested: true,
      });
      return sets;
    }, []);
  };

  // Initialize a new active workout once when this screen mounts, if one doesn't
  // already exist. This uses the functional setState form + an empty dependency
  // array so it runs exactly once on mount and never re-fires just because
  // Finish/Discard set activeWorkout to null on the way out (which previously
  // caused a brand-new empty workout to be silently recreated behind them).
  useEffect(() => {
    const plan = activePlanId ? plans.find(p => p.id === activePlanId) : undefined;

    setActiveWorkout(prev => prev ?? {
      id: Math.random().toString(36).substring(2, 9),
      startTime: Date.now(),
      planId: activePlanId || undefined,
      exercises: (plan?.exercises ?? []).map(planEx => ({
        id: Math.random().toString(36).substring(2, 9),
        exerciseId: planEx.exerciseId,
        sets: buildSetsFromPlan(planEx.exerciseId, planEx.sets),
      })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync initial and newly added pending exercises with historical suggestions
  useEffect(() => {
    if (pendingExercises.length > 0 && activeWorkout) {
      const newSessionExercises = pendingExercises.map(e => {
        const { isSuggested, ...values } = getSuggestedSet(e.id, 0, []);
        return {
          id: Math.random().toString(36).substring(2, 9),
          exerciseId: e.id,
          sets: [{
            id: '1',
            ...values,
            isCompleted: false,
            // Track if it's currently showing a suggestion value
            _isSuggested: isSuggested,
          }]
        };
      });

      setActiveWorkout(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          exercises: [...prev.exercises, ...newSessionExercises],
        };
      });
      clearPending();
    }
  }, [pendingExercises, activeWorkout, clearPending]);

  // Applies a swap requested from the picker. Replaces the target exercise in
  // place - same slot, same SessionExercise id, so the row doesn't jump and its
  // React key stays put - rather than appending, which is what made "Swap"
  // behave like a second "Add".
  //
  // Only the set COUNT survives a swap. Every value is erased and every set is
  // marked unfinished, because none of it was performed on the exercise now
  // occupying the slot - a weight logged against Back Squats is not a Leg Press
  // weight, even though both log the same columns.
  //
  // The blanks are left genuinely empty rather than pre-filled from the new
  // exercise's history the way a freshly added exercise would be: "erase" is
  // meant to be visible, and greyed suggestions reappearing in the fields read
  // as though nothing had been cleared.
  useEffect(() => {
    if (!pendingSwap || !activeWorkout) return;

    const { sessionExerciseId, exercise } = pendingSwap;

    setActiveWorkout(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map(ex => {
          // No match means the swap outlived the workout it was meant for (a
          // pick abandoned into a new session). Left as a no-op, and cleared
          // below either way - which is why this buffer needs no other guard.
          if (ex.id !== sessionExerciseId) return ex;

          return {
            ...ex,
            exerciseId: exercise.id,
            // Built from scratch, never spread over the old set: a spread would
            // carry the outgoing exercise's weight and reps straight back in.
            // Omitting the value fields leaves them undefined, which is what
            // "empty" means here - never 0, which would read as a real target.
            // _isSuggested is left off too: these are blanks, not placeholders.
            sets: ex.sets.map(set => ({
              // Kept so React doesn't tear down and rebuild every row. Set ids
              // only have to be unique within their exercise, which still holds.
              id: set.id,
              isCompleted: false,
            })),
          };
        }),
      };
    });

    clearPendingSwap();
    // Deps are the buffer and its clearer only. activeWorkout is read in the
    // guard but left out on purpose: it changes on every keystroke, and
    // including it would re-invoke this effect throughout the session. Not a
    // correctness risk - clearPendingSwap batches with the write above, so any
    // re-run finds pendingSwap already null and returns at the guard - but the
    // buffer is what this effect is actually waiting on, so that is what it
    // watches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSwap, clearPendingSwap]);

  // Timer: Calculate elapsed seconds inside the interval
  useEffect(() => {
    if (!activeWorkout) return;
    setElapsed(Math.floor((Date.now() - activeWorkout.startTime) / 1000));
    const interval = setInterval(() => {
      setElapsed(Math.floor((Date.now() - activeWorkout.startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [activeWorkout?.startTime]);

  // Finishing or discarding always lands on the dashboard, even when the
  // workout was launched from a plan (index -> plans/[id] -> active), where a
  // plain back() would drop the user on the plan screen instead.
  // dismissAll() pops the stack back to its first screen (Home) rather than
  // pushing a second copy of it the way replace('/') would.
  const goHome = () => {
    if (router.canDismiss()) {
      router.dismissAll();
    } else {
      router.navigate('/');
    }
  };

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? hrs + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addSet = (exerciseIndex: number) => {
    // Both guards matter: activeWorkout is null for a frame after Finish/
    // Discard, and the index can outlive its exercise if a queued tap lands
    // after removeExercise has spliced the list.
    const currentExercise = sessionExercises[exerciseIndex];
    if (!activeWorkout || !currentExercise) return;

    const currentSets = currentExercise.sets;
    const nextSetIndex = currentSets.length;
    const exerciseId = currentExercise.exerciseId;

    const { isSuggested, ...values } = getSuggestedSet(exerciseId, nextSetIndex, currentSets);

    const newSet: ActiveSetEntry = {
      id: Math.random().toString(36).substring(2, 9),
      ...values,
      isCompleted: false,
      _isSuggested: isSuggested,
    };
    
    setActiveWorkout(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) =>
          i === exerciseIndex ? { ...ex, sets: [...ex.sets, newSet] } : ex
        ),
      };
    });
  };

  // Prepends a generated warm-up ramp to an exercise.
  //
  // Marked `_isSuggested` like a plan's targets: these are prescribed, not
  // performed. That greys them out and lets handleFinish drop any the user
  // never ticked off, so a ramp they skipped is never saved as real work.
  const applyWarmupSets = (exerciseIndex: number, input?: string) => {
    // Some locales type a decimal comma; parseFloat would stop at it.
    const targetWeight = parseFloat((input ?? '').trim().replace(',', '.'));
    // Handed over in the user's own unit, deliberately unconverted: the ramp
    // snaps to whichever plates that unit is loaded with (2.5kg / 5lb), which
    // it can only do if it sees the number the user actually typed. The
    // weights that come back are already kg, so they drop straight into the
    // workout below. NaN needs no guard - generateWarmupSets rejects any
    // non-finite target and returns [], which fires the alert.
    const warmupSets = generateWarmupSets(targetWeight, weightUnit);

    if (warmupSets.length === 0) {
      Alert.alert(
        "Invalid Weight",
        "Enter a working weight above 0 to generate warm-up sets."
      );
      return;
    }

    const newSets: ActiveSetEntry[] = warmupSets.map(({ weight, reps }) => ({
      id: Math.random().toString(36).substring(2, 9),
      weight,
      reps,
      isCompleted: false,
      _isSuggested: true,
    }));

    setActiveWorkout(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) =>
          // Prepended, never merged: existing sets are carried through
          // untouched, so anything already logged or ticked off survives.
          i === exerciseIndex ? { ...ex, sets: [...newSets, ...ex.sets] } : ex
        ),
      };
    });
  };

  // Alert.prompt is iOS-only - on Android it is a silent no-op, which is why
  // the button that calls this is gated on the platform.
  const handleWarmup = (exerciseIndex: number, exerciseName: string) => {
    Alert.prompt(
      "Warm-Up Sets",
      // The unit is named because this is a bare numeric field with no column
      // header to infer it from, unlike every other weight input in the app.
      `Target working weight for ${exerciseName}, in ${WEIGHT_UNIT_SUFFIX[weightUnit]}? Warm-up sets will be added before your working sets.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Generate",
          onPress: (value?: string) => applyWarmupSets(exerciseIndex, value),
        },
      ],
      'plain-text',
      '',
      'numeric'
    );
  };

  const removeExercise = (exerciseIndex: number) => {
    Alert.alert(
      "Remove Exercise",
      "Are you sure you want to remove this exercise and all its logged sets from the current workout?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Remove",
          style: "destructive",
          onPress: () => {
            setActiveWorkout(prev => {
              if (!prev) return prev;
              return {
                ...prev,
                exercises: prev.exercises.filter((_, i) => i !== exerciseIndex),
              };
            });
          }
        }
      ]
    );
  };

  // Which exercise's action sheet is open, by position. Safe to hold an index:
  // the sheet covers the screen, so nothing can reorder the list underneath it.
  const [menuExerciseIndex, setMenuExerciseIndex] = useState<number | null>(null);

  const menuSessionExercise =
    menuExerciseIndex === null ? undefined : sessionExercises[menuExerciseIndex];

  const menuExerciseInfo: Exercise | undefined = menuSessionExercise
    ? exercises.find(e => e.id === menuSessionExercise.exerciseId)
    : undefined;

  const openExerciseMenu = (exerciseIndex: number) => {
    // A live keyboard would sit on top of a sheet anchored to the bottom edge.
    Keyboard.dismiss();
    setMenuExerciseIndex(exerciseIndex);
  };

  // Every per-exercise action, gathered behind the header's ellipsis. Replaces
  // the row of bare icons that used to sit there, which had no labels and grew
  // with each feature added.
  //
  // Recomputed each render rather than memoised: it's three object literals,
  // and the deps would be handlers that are themselves rebuilt every render.
  //
  // Neither destructive handler is re-confirmed here - removeExercise and
  // handleWarmup each open their own Alert, and red text is not a confirmation.
  const buildExerciseMenuActions = (): ActionSheetAction[] => {
    if (menuExerciseIndex === null || !menuSessionExercise) return [];

    // Everything the handlers need is pulled into locals HERE, before any of
    // them is defined. They don't run until the sheet has finished animating
    // out, by which point menuExerciseIndex is already back to null - so no
    // handler below may read that state, only these captured values.
    //
    // Two handles, deliberately: the index is what the existing local handlers
    // take, and is safe because the sheet blocks interaction so the list can't
    // reorder underneath it. The id is the durable one - it's the only handle
    // that still means anything after crossing to another screen, where a
    // position would be worthless.
    const exerciseIndex = menuExerciseIndex;
    const sessionExerciseId = menuSessionExercise.id;
    const exerciseName = menuExerciseInfo?.name ?? 'this exercise';
    const actions: ActionSheetAction[] = [];

    // Loaded, rep-counted lifts only - a ramp is meaningless for a stretch or a
    // run. Asked of exercise-fields.ts rather than matched against category
    // strings here, so the rule lives in one place (see supportsWarmupSets).
    // Still iOS-gated: the Alert.prompt it opens is a silent no-op on Android,
    // so on Android the entry would be present but dead.
    if (Platform.OS === 'ios' && supportsWarmupSets(menuExerciseInfo?.category)) {
      actions.push({
        label: 'Generate Warm-up Sets',
        icon: 'flame-outline',
        onPress: () => handleWarmup(exerciseIndex, exerciseName),
      });
    }

    actions.push({
      label: 'Swap Exercise',
      icon: 'swap-horizontal',
      // Carries the captured id, never the index: this is the one action that
      // hands off to another screen, and it has to still identify the right
      // exercise once the picker comes back.
      // select.tsx reads it back off the route and answers with
      // requestExerciseSwap, which the swap effect above drains.
      onPress: () => router.push({
        pathname: '/workout/select',
        params: { swapTargetId: sessionExerciseId },
      }),
    });

    actions.push({
      label: 'Remove Exercise',
      icon: 'trash-outline',
      isDestructive: true,
      onPress: () => removeExercise(exerciseIndex),
    });

    return actions;
  };

  // Removes a single set, reached by swiping its row left and tapping Delete.
  //
  // Identified by its *position*, never by `set.id`: those are only unique
  // within an exercise (every exercise added through the picker starts with a
  // set literally id'd '1'), so a session-wide id match would delete the wrong
  // row. The owning exercise is matched by SessionExercise.id rather than an
  // index so a queued tap can't land on a neighbour after removeExercise has
  // spliced the list. Filtering by index rather than splicing keeps the update
  // immutable, which setActiveWorkout requires.
  const handleRemoveSet = (sessionExerciseId: string, setIndex: number) => {
    setActiveWorkout(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map(ex =>
          ex.id === sessionExerciseId
            ? { ...ex, sets: ex.sets.filter((_, i) => i !== setIndex) }
            : ex
        ),
      };
    });
  };

  // `value` is narrowed from `any`: numeric fields commit `number | undefined`
  // (undefined is a cleared field, never 0) and isCompleted commits a boolean.
  const updateSet = (
    exerciseIndex: number,
    setIndex: number,
    field: keyof SetEntry,
    value: number | boolean | undefined,
  ) => {
    setActiveWorkout(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        exercises: prev.exercises.map((ex, i) =>
          i === exerciseIndex ? {
            ...ex,
            sets: ex.sets.map((set, sIdx) => sIdx === setIndex ? {
              ...set,
              [field]: value,
              // Once the user modifies weight, reps, or duration, it's no longer a pure suggestion
              _isSuggested: false,
            } : set),
          } : ex
        ),
      };
    });
  };

  // Ticking a set off starts the rest clock. Only on the way from unchecked to
  // checked - un-ticking is a correction, and leaving the current rest running
  // through it is less surprising than silently cancelling it.
  const toggleSetCompleted = (exerciseIndex: number, setIndex: number, wasCompleted: boolean) => {
    updateSet(exerciseIndex, setIndex, 'isCompleted', !wasCompleted);
    if (!wasCompleted && settings.isRestTimerEnabled) {
      startRest(settings.restTimerDuration);
    }
  };

  // A set only counts as "logged" if it has real values AND isn't just an
  // untouched historical suggestion sitting there unconfirmed. Only the fields
  // the category tracks are considered, so a stretch logged as 30s isn't thrown
  // away for having no weight against it.
  const isSetEmpty = (set: ActiveSetEntry, fields: SetField[]) =>
    fields.every(field => isEmptySetValue(set[field]));

  const isUntouchedSuggestion = (set: ActiveSetEntry) => !!set._isSuggested && !set.isCompleted;

  const handleFinish = () => {
    // Nothing logged at all - treat this the same as discarding rather than
    // silently saving an empty session to history.
    if (sessionExercises.length === 0) {
      Alert.alert(
        "No Exercises Logged",
        "You haven't added any exercises yet. Discard this workout?",
        [
          { text: "Keep Going", style: "cancel" },
          {
            text: "Discard",
            style: "destructive",
            onPress: () => {
              setActiveWorkout(null);
              goHome();
            }
          }
        ]
      );
      return;
    }

    // Check to see if any invalid sets exist across all exercises
    let hasInvalidSets = false;

    for (const ex of sessionExercises) {
      const fields = fieldsFor(ex.exerciseId);

      for (const set of ex.sets) {
        if (isSetEmpty(set, fields) || isUntouchedSuggestion(set)) {
          hasInvalidSets = true;
          break;
        }
      }
      if (hasInvalidSets) break;
    }

    // Shared logic to clean and save the session
    const finalizeWorkout = () => {
      const cleanedExercises = sessionExercises
        .map(ex => {
          const fields = fieldsFor(ex.exerciseId);

          // Filter out invalid/untouched sets and strip the temporary
          // _isSuggested flag. Explicitly typed rather than `any`: the return
          // annotation is what forces every runtime-only field to be stripped
          // here, so a future ActiveSetEntry flag can't leak into persisted
          // history, AsyncStorage or the cloud-sync payload.
          const validSets: SetEntry[] = ex.sets
            .filter(set => !isSetEmpty(set, fields) && !isUntouchedSuggestion(set))
            .map(({ _isSuggested, ...rest }: ActiveSetEntry): SetEntry => rest);

          return { ...ex, sets: validSets };
        })
        // Filter out any exercises that ended up with 0 valid sets
        .filter(ex => ex.sets.length > 0);

      // Even though sessionExercises wasn't empty going in, every set could have
      // been empty/untouched and gotten filtered out above - let the user know
      // nothing was saved instead of silently discarding.
      if (cleanedExercises.length === 0) {
        Alert.alert(
          "Workout Discarded",
          "No sets were logged, so this workout wasn't added to your history.",
          [
            {
              text: "OK",
              onPress: () => {
                setActiveWorkout(null);
                goHome();
              }
            }
          ]
        );
        return;
      }

      saveSession({
        id: Math.random().toString(36).substring(2, 9),
        date: new Date().toISOString(),
        duration: elapsed,
        exercises: cleanedExercises,
      });
      setActiveWorkout(null);
      goHome();
    };

    // Trigger the appropriate alert based on the validation check
    if (hasInvalidSets) {
      Alert.alert(
        "Missing Values",
        "Some sets are missing values. Finish anyway? Empty sets will be discarded.",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Finish", style: "default", onPress: finalizeWorkout }
        ]
      );
    } else {
      Alert.alert(
        "Finish Workout",
        "Are you sure you want to end this session?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Finish", style: "default", onPress: finalizeWorkout }
        ]
      );
    }
  };

  const handleDiscard = () => {
    Alert.alert(
      "Discard Workout",
      "Are you sure you want to discard this active workout? All progress will be lost.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Discard",
          style: "destructive",
          onPress: () => {
            setActiveWorkout(null);
            goHome();
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* This screen is a headerShown:false fullScreenModal, so it insets
          itself. Was a hardcoded paddingTop: 60, which was a guess at one
          device's notch and wrong on every other. */}
      <View style={[styles.header, { paddingTop: insets.top + Spacing.sm }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
          <TouchableOpacity onPress={() => router.back()}>
            <Ionicons name="chevron-down" size={28} color={Colors.primary} />
          </TouchableOpacity>
          <View>
            <Text style={styles.timer}>{formatTime(elapsed)}</Text>
            <Text style={styles.status}>Workout in progress</Text>
          </View>
        </View>
        <View style={{ flexDirection: 'row', gap: Spacing.sm }}>
          <Button title="Discard" variant="danger" size="compact" onPress={handleDiscard} />
          <Button title="Finish" variant="primary" size="compact" onPress={handleFinish} />
        </View>
      </View>

      {/* Only the scroll area avoids the keyboard. Its bottom edge IS the screen
          bottom (the rest bar below it is absolutely positioned), so KAV's own
          frame measurement already accounts for the header - no
          keyboardVerticalOffset needed. */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.keyboardAvoider}
      >
        <ScrollView
          ref={scrollRef}
          // Height of the visible area, which shrinks as the keyboard opens -
          // useFocusScroll needs it to know whether a block fits above it.
          onLayout={onViewportLayout}
          contentContainerStyle={styles.scrollContent}
          // A tap on a set's checkmark, "+ Add Set" or "Add Exercise" fires
          // straight away instead of being swallowed as a keyboard dismiss.
          // Safe here because <SetValueInput /> commits on every keystroke, so
          // there's no pending value waiting on blur to be saved.
          keyboardShouldPersistTaps="handled"
          // Swipe the keyboard away: iOS can track the finger, Android can't.
          keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
        >
          {sessionExercises.map((sessionEx, exIdx) => {
            const exerciseInfo = exercises.find(e => e.id === sessionEx.exerciseId);
            const fields = getSetFields(exerciseInfo?.category);
            return (
              <View
                key={sessionEx.id}
                style={styles.exerciseContainer}
                onLayout={measureBlock(sessionEx.id)}
              >
                <View style={styles.exerciseHeader}>
                  <ExerciseNameLink
                    exercise={exerciseInfo}
                    style={styles.exerciseTitle}
                    iconSize={18}
                  />
                  {/* One ellipsis opens every action for this exercise. Not
                      platform-gated: <ActionSheet /> is plain JS, so unlike the
                      ActionSheetIOS call it replaced it works on Android too. */}
                  <TouchableOpacity
                    onPress={() => openExerciseMenu(exIdx)}
                    accessibilityRole="button"
                    accessibilityLabel={`Actions for ${exerciseInfo?.name ?? 'this exercise'}`}
                    // Reaches the 44pt target without boxing the icon, which
                    // would grow every exercise header by ~18pt.
                    hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                  >
                    <Ionicons name="ellipsis-horizontal" size={22} color={Colors.textSecondary} />
                  </TouchableOpacity>
                </View>

                {/* Columns are driven by the exercise's category: weight/reps for
                    lifts, time/distance for cardio, time alone for stretches,
                    reps alone for plyometrics. A single-field exercise gets a
                    spacer so its input stays the same width as everything else. */}
                <View style={styles.setLabels}>
                  <Text style={[styles.label, { width: 40 }]}>Set</Text>
                  {fields.map(field => (
                    <Text key={field} style={[styles.label, { flex: 1 }]}>
                      {setFieldLabels[field]}
                    </Text>
                  ))}
                  {fields.length === 1 && <View style={{ flex: 1 }} />}
                  <View style={{ width: 40 }} />
                </View>

                {sessionEx.sets.map((set, setIdx) => {
                  return (
                    <SwipeableSetRow
                      key={set.id}
                      onDelete={() => handleRemoveSet(sessionEx.id, setIdx)}
                      // Measurements are keyed by index, not set.id - ids aren't
                      // unique across exercises (new ones all start at '1').
                      // Indices aren't stable (warm-up sets prepend, swipe-delete
                      // removes), but that's safe: any shift moves the following
                      // rows' y, so onLayout re-fires and re-keys them. Deleting
                      // can leave a stale entry at the old trailing index, which
                      // is never read - scrollToRow is only ever called from a
                      // row that's currently rendered.
                      onLayout={measureRow(sessionEx.id, setIdx)}
                    >
                      <Text style={styles.setText}>{setIdx + 1}</Text>

                      {fields.map(field => (
                        <SetValueInput
                          key={field}
                          // Converted on the way in and straight back out on
                          // the way to updateSet, so the stored set stays kg.
                          value={toDisplaySetValue(field, set[field], weightUnit)}
                          allowDecimal={SET_FIELD_ALLOWS_DECIMAL[field]}
                          isSuggested={set._isSuggested}
                          onChangeValue={(val) =>
                            updateSet(exIdx, setIdx, field, toStorageSetValue(field, val, weightUnit))
                          }
                          onFocus={() => scrollToRow(sessionEx.id, setIdx)}
                        />
                      ))}
                      {fields.length === 1 && <View style={{ flex: 1 }} />}

                      <TouchableOpacity
                        onPress={() => toggleSetCompleted(exIdx, setIdx, set.isCompleted)}
                        style={styles.checkButton}
                      >
                        <Ionicons
                          name={set.isCompleted ? "checkmark-circle" : "ellipse-outline"}
                          size={24}
                          color={set.isCompleted ? Colors.primary : Colors.border}
                        />
                      </TouchableOpacity>
                    </SwipeableSetRow>
                  );
                })}

                <TouchableOpacity style={styles.addSetButton} onPress={() => addSet(exIdx)}>
                  <Text style={styles.addSetText}>+ Add Set</Text>
                </TouchableOpacity>
              </View>
            );
          })}

          <Button
            title="Add Exercise"
            variant="secondary"
            icon="add"
            onPress={() => router.push('/workout/select')}
            style={styles.addExerciseButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Floats over the scroll content, outside the KeyboardAvoidingView, so it
          stays anchored to the true bottom edge instead of being shoved around
          when the keyboard opens. Finish/Discard live in the header on this
          screen, so the bottom edge is free. */}
      <RestTimerBar timeLeft={restTimeLeft} isActive={isResting} onSkip={stopRest} />

      {/* One sheet for the whole screen rather than one per exercise row: which
          exercise it acts on is carried by menuExerciseIndex. */}
      <ActionSheet
        visible={menuExerciseIndex !== null}
        title={menuExerciseInfo?.name}
        actions={buildExerciseMenuActions()}
        onClose={() => setMenuExerciseIndex(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.card,
  },
  timer: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  status: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  keyboardAvoider: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md,
    // Clears the floating rest timer bar (~60pt tall, offset Spacing.xl from
    // the bottom) so it can never sit on top of the last row or Add Exercise,
    // and gives the last set row enough slack to scroll clear of the keyboard
    // once KeyboardAvoidingView has shortened the visible area.
    paddingBottom: Spacing.xl * 4,
  },
  exerciseContainer: {
    marginBottom: Spacing.xl,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  exerciseTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
  },
  setLabels: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  // The set row's own layout (direction, gap, bottom margin) lives in
  // <SwipeableSetRow />: it has to sit inside the swiped area, while the margin
  // has to sit outside it, and only the component knows which is which.
  setText: {
    width: 40,
    color: Colors.text,
    textAlign: 'center',
    fontWeight: '600',
  },
  checkButton: {
    width: 40,
    alignItems: 'center',
  },
  addSetButton: {
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  addSetText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  // Layout only - <Button> owns the border, padding and radius.
  addExerciseButton: {
    marginTop: Spacing.md,
  },
});