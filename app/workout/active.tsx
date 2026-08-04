import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { ExerciseNameLink } from "../../components/ExerciseNameLink";
import { RestTimerBar } from "../../components/RestTimerBar";
import { SetValueInput } from "../../components/SetValueInput";
import {
  getSetFields,
  pickSetFields,
  SET_FIELD_ALLOWS_DECIMAL,
  SET_FIELD_LABELS,
  SetField,
  SetValues,
  supportsWarmupSets,
} from "../../constants/exercise-fields";
import { isEmptySetValue } from "../../constants/set-values";
import { ActiveSetEntry, Colors, PlanSet, SetEntry, Spacing } from "../../constants/theme";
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
    exercises,
    plans
  } = useWorkout();
  
  const [elapsed, setElapsed] = useState(0);
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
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
    const warmupSets = generateWarmupSets(targetWeight);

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
      `Target working weight for ${exerciseName}? Warm-up sets will be added before your working sets.`,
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
                  {/* Grouped so the header stays a two-part row (name | actions)
                      rather than letting space-between spread three children. */}
                  <View style={styles.exerciseActions}>
                    {/* Only for loaded, rep-counted lifts - a ramp is meaningless
                        for a stretch or a run. Gated on iOS because the prompt
                        it opens does nothing on Android. */}
                    {Platform.OS === 'ios' && supportsWarmupSets(exerciseInfo?.category) && (
                      <TouchableOpacity
                        onPress={() => handleWarmup(exIdx, exerciseInfo?.name ?? 'this exercise')}
                        accessibilityRole="button"
                        accessibilityLabel="Add warm-up sets"
                        // Reaches the 44pt target without boxing the icon.
                        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                      >
                        <Ionicons name="flame-outline" size={20} color={Colors.primary} />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity onPress={() => removeExercise(exIdx)}>
                      <Ionicons name="trash-outline" size={20} color={Colors.error} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Columns are driven by the exercise's category: weight/reps for
                    lifts, time/distance for cardio, time alone for stretches,
                    reps alone for plyometrics. A single-field exercise gets a
                    spacer so its input stays the same width as everything else. */}
                <View style={styles.setLabels}>
                  <Text style={[styles.label, { width: 40 }]}>Set</Text>
                  {fields.map(field => (
                    <Text key={field} style={[styles.label, { flex: 1 }]}>
                      {SET_FIELD_LABELS[field]}
                    </Text>
                  ))}
                  {fields.length === 1 && <View style={{ flex: 1 }} />}
                  <View style={{ width: 40 }} />
                </View>

                {sessionEx.sets.map((set, setIdx) => {
                  return (
                    <View
                      key={set.id}
                      style={styles.setRow}
                      // Keyed by index, not set.id - ids aren't unique across
                      // exercises (new ones all start at '1'). Indices are no
                      // longer stable now that warm-up sets prepend, but that's
                      // safe: prepending shifts every following row's y, so
                      // onLayout re-fires and re-keys the measurements. Set
                      // count only grows, so no stale keys are left behind.
                      onLayout={measureRow(sessionEx.id, setIdx)}
                    >
                      <Text style={styles.setText}>{setIdx + 1}</Text>

                      {fields.map(field => (
                        <SetValueInput
                          key={field}
                          value={set[field]}
                          allowDecimal={SET_FIELD_ALLOWS_DECIMAL[field]}
                          isSuggested={set._isSuggested}
                          onChangeValue={(val) => updateSet(exIdx, setIdx, field, val)}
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
                    </View>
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
  exerciseActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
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
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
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