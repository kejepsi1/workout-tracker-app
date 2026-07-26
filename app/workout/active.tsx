import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ActiveSetEntry, BorderRadius, Colors, SetEntry, Spacing } from "../../constants/theme";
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
    exercises
  } = useWorkout();
  
  const [elapsed, setElapsed] = useState(0);
  const sessionExercises = activeWorkout?.exercises || [];
  
  // Helper to find historical sets for a given exercise index-by-index
  const getSuggestedSet = (exerciseId: string, setIdx: number, currentSets: SetEntry[]) => {
    // 1. Search workout history for the last occurrence of this exercise
    for (const session of sessions) {
      const pastExercise = session.exercises.find(e => e.exerciseId === exerciseId);
      if (pastExercise && pastExercise.sets[setIdx]) {
        return {
          weight: pastExercise.sets[setIdx].weight || 0,
          reps: pastExercise.sets[setIdx].reps || 0,
          duration: pastExercise.sets[setIdx].duration || 0,
          isSuggested: true,
        };
      }
    }

    // 2. Fallback: If no history exists, use the previous set in the current session
    const prevSet = currentSets[setIdx - 1];
    if (prevSet) {
      return {
        weight: prevSet.weight || 0,
        reps: prevSet.reps || 0,
        duration: prevSet.duration || 0,
        isSuggested: true,
      };
    }

    // 3. Absolute default
    return { weight: 0, reps: 0, duration: 0, isSuggested: false };
  };

  // Initialize a new active workout once when this screen mounts, if one doesn't
  // already exist. This uses the functional setState form + an empty dependency
  // array so it runs exactly once on mount and never re-fires just because
  // Finish/Discard set activeWorkout to null on the way out (which previously
  // caused a brand-new empty workout to be silently recreated behind them).
  useEffect(() => {
    setActiveWorkout(prev => prev ?? {
      id: Math.random().toString(36).substring(2, 9),
      startTime: Date.now(),
      planId: activePlanId || undefined,
      exercises: [],
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync initial and newly added pending exercises with historical suggestions
  useEffect(() => {
    if (pendingExercises.length > 0 && activeWorkout) {
      const newSessionExercises = pendingExercises.map(e => {
        const suggestion = getSuggestedSet(e.id, 0, []);
        return {
          id: Math.random().toString(36).substring(2, 9),
          exerciseId: e.id,
          sets: [{
            id: '1',
            weight: suggestion.weight,
            reps: suggestion.reps,
            duration: suggestion.duration,
            isCompleted: false,
            // Track if it's currently showing a suggestion value
            _isSuggested: suggestion.isSuggested,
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

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? hrs + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addSet = (exerciseIndex: number) => {
    if (!activeWorkout) return;
    const currentSets = sessionExercises[exerciseIndex].sets;
    const nextSetIndex = currentSets.length;
    const exerciseId = sessionExercises[exerciseIndex].exerciseId;

    const suggestion = getSuggestedSet(exerciseId, nextSetIndex, currentSets);

    const newSet: ActiveSetEntry = {
      id: Math.random().toString(36).substring(2, 9),
      weight: suggestion.weight,
      reps: suggestion.reps,
      duration: suggestion.duration,
      isCompleted: false,
      _isSuggested: suggestion.isSuggested,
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

  const updateSet = (exerciseIndex: number, setIndex: number, field: keyof SetEntry, value: any) => {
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

  // A set only counts as "logged" if it has real values AND isn't just an
  // untouched historical suggestion sitting there unconfirmed.
  const isSetEmpty = (set: any, isCardio: boolean) => {
    const mainVal = isCardio ? set.duration : set.weight;
    return (!set.reps || set.reps === 0) && (!mainVal || mainVal === 0);
  };
  const isUntouchedSuggestion = (set: any) => !!set._isSuggested && !set.isCompleted;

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
              router.back();
            }
          }
        ]
      );
      return;
    }

    // Check to see if any invalid sets exist across all exercises
    let hasInvalidSets = false;

    for (const ex of sessionExercises) {
      const exerciseInfo = exercises.find(e => e.id === ex.exerciseId);
      const isCardio = exerciseInfo?.type === 'cardio';

      for (const set of ex.sets) {
        if (isSetEmpty(set, isCardio) || isUntouchedSuggestion(set)) {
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
          const exerciseInfo = exercises.find(e => e.id === ex.exerciseId);
          const isCardio = exerciseInfo?.type === 'cardio';

          // Filter out invalid/untouched sets and strip the temporary _isSuggested flag
          const validSets = ex.sets
            .filter(set => !isSetEmpty(set, isCardio) && !isUntouchedSuggestion(set))
            .map(({ _isSuggested, ...rest }: any) => rest);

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
                router.back();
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
      router.back();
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
            router.back();
          }
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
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
          <TouchableOpacity style={styles.discardButton} onPress={handleDiscard}>
            <Text style={styles.discardButtonText}>Discard</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.finishButton} onPress={handleFinish}>
            <Text style={styles.finishButtonText}>Finish</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {sessionExercises.map((sessionEx, exIdx) => {
          const exerciseInfo = exercises.find(e => e.id === sessionEx.exerciseId);
          return (
            <View key={sessionEx.id} style={styles.exerciseContainer}>
              <View style={styles.exerciseHeader}>
                <Text style={styles.exerciseTitle}>{exerciseInfo?.name || 'Exercise'}</Text>
                <TouchableOpacity onPress={() => removeExercise(exIdx)}>
                  <Ionicons name="trash-outline" size={20} color={Colors.error} />
                </TouchableOpacity>
              </View>
              
              <View style={styles.setLabels}>
                <Text style={[styles.label, { width: 40 }]}>Set</Text>
                <Text style={[styles.label, { flex: 1 }]}>
                  {exerciseInfo?.type === 'cardio' ? 'Time (sec)' : 'Weight (kg)'}
                </Text>
                <Text style={[styles.label, { flex: 1 }]}>Reps</Text>
                <View style={{ width: 40 }} />
              </View>

              {sessionEx.sets.map((set: any, setIdx) => {
                const isCardio = exerciseInfo?.type === 'cardio';
                const mainVal = isCardio ? set.duration : set.weight;

                return (
                  <View key={set.id} style={styles.setRow}>
                    <Text style={styles.setText}>{setIdx + 1}</Text>
                    
                    {/* Main Value Input (Weight / Duration) */}
                    <TextInput
                      style={[
                        styles.setInput, 
                        set._isSuggested && styles.suggestedInputText
                      ]}
                      keyboardType="numeric"
                      placeholder="-"
                      placeholderTextColor={Colors.textSecondary}
                      value={mainVal !== undefined && mainVal !== null ? mainVal.toString() : ''}
                      onChangeText={(val) => {
                        const numVal = parseFloat(val);
                        updateSet(exIdx, setIdx, isCardio ? 'duration' : 'weight', isNaN(numVal) ? 0 : numVal);
                      }}
                    />

                    {/* Reps Input */}
                    <TextInput
                      style={[
                        styles.setInput, 
                        set._isSuggested && styles.suggestedInputText
                      ]}
                      keyboardType="numeric"
                      placeholder="-"
                      placeholderTextColor={Colors.textSecondary}
                      value={set.reps !== undefined && set.reps !== null ? set.reps.toString() : ''}
                      onChangeText={(val) => {
                        const numVal = parseInt(val);
                        updateSet(exIdx, setIdx, 'reps', isNaN(numVal) ? 0 : numVal);
                      }}
                    />

                    <TouchableOpacity 
                      onPress={() => updateSet(exIdx, setIdx, 'isCompleted', !set.isCompleted)}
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

        <TouchableOpacity 
          style={styles.addExerciseButton}
          onPress={() => router.push('/workout/select')}
        >
          <Text style={styles.addExerciseText}>Add Exercise</Text>
        </TouchableOpacity>
      </ScrollView>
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
    paddingTop: 60,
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
  finishButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  finishButtonText: {
    color: Colors.background,
    fontWeight: 'bold',
  },
  discardButton: {
    backgroundColor: 'transparent',
    borderColor: Colors.error,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  discardButtonText: {
    color: Colors.error,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 100,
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
  setInput: {
    flex: 1,
    backgroundColor: Colors.card,
    color: Colors.text,
    textAlign: 'center',
    padding: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  suggestedInputText: {
    color: Colors.textSecondary, // Renders pre-filled suggestions in gray/light-gray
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
  addExerciseButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  addExerciseText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
});