import { useCallback, useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { normalizePlanSet } from '../constants/set-values';
import { PlanExercise, PlanSet, TrainingPlan } from '../constants/theme';
import { useWorkout } from './use-workout';

const createId = () => Math.random().toString(36).substring(2, 9);

// No numeric fields at all: a brand-new target set is *empty*, not "0kg x 0".
// A stored 0 reads as a deliberate target and would suppress the historical
// suggestion the active workout screen would otherwise pre-fill.
const emptySet = (): PlanSet => ({ id: createId() });

/**
 * Shared editing state for a Training Plan. Backs both the "New Plan" builder
 * and the plan detail/edit screen so the two can never drift apart.
 *
 * Pass an existing plan to edit it, or nothing to build one from scratch.
 */
export function usePlanEditor(initialPlan?: TrainingPlan) {
  const { pendingExercises, clearPending } = useWorkout();
  const [name, setName] = useState(initialPlan?.name ?? '');
  const [planExercises, setPlanExercises] = useState<PlanExercise[]>(initialPlan?.exercises ?? []);

  // `plans` hydrates from AsyncStorage asynchronously, so an edit screen can
  // mount before its plan exists. Seed the form the moment a plan (or a
  // different plan) arrives - keyed on the id so re-renders of the same plan
  // never clobber in-progress edits.
  useEffect(() => {
    if (!initialPlan) return;
    setName(initialPlan.name);
    setPlanExercises(initialPlan.exercises);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPlan?.id]);

  // Drain the shared pendingExercises buffer that /workout/select writes into.
  useEffect(() => {
    if (pendingExercises.length === 0) return;
    setPlanExercises(prev => [
      ...prev,
      ...pendingExercises.map(exercise => ({
        id: createId(),
        exerciseId: exercise.id,
        sets: [emptySet()],
      })),
    ]);
    clearPending();
  }, [pendingExercises, clearPending]);

  // A new set inherits the previous set's targets - plans are usually
  // straight sets, so this is the fastest path to "3 x 5 @ 100kg".
  const addSet = useCallback((exerciseIndex: number) => {
    setPlanExercises(prev => prev.map((ex, i) => {
      if (i !== exerciseIndex) return ex;
      const lastSet = ex.sets[ex.sets.length - 1];
      return {
        ...ex,
        sets: [...ex.sets, lastSet ? { ...lastSet, id: createId() } : emptySet()],
      };
    }));
  }, []);

  const removeSet = useCallback((exerciseIndex: number, setIndex: number) => {
    setPlanExercises(prev => prev.map((ex, i) =>
      i === exerciseIndex ? { ...ex, sets: ex.sets.filter((_, s) => s !== setIndex) } : ex
    ));
  }, []);

  const updateSet = useCallback((
    exerciseIndex: number,
    setIndex: number,
    field: keyof Omit<PlanSet, 'id'>,
    value: number,
  ) => {
    setPlanExercises(prev => prev.map((ex, i) =>
      i === exerciseIndex ? {
        ...ex,
        sets: ex.sets.map((set, s) => (s === setIndex ? { ...set, [field]: value } : set)),
      } : ex
    ));
  }, []);

  const removeExercise = useCallback((exerciseIndex: number) => {
    Alert.alert(
      'Remove Exercise',
      'Remove this exercise and all of its target sets from the plan?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => setPlanExercises(prev => prev.filter((_, i) => i !== exerciseIndex)),
        },
      ]
    );
  }, []);

  // A plan is only worth saving once it has a name and at least one exercise
  // that actually carries a set.
  const canSave = name.trim().length > 0 && planExercises.some(ex => ex.sets.length > 0);

  // Targets the user typed and then cleared come back as 0. Strip those on the
  // way out so the persisted plan only ever holds real targets - anything left
  // empty is filled from workout history when the session starts.
  const buildPlan = useCallback((id: string): TrainingPlan => ({
    id,
    name: name.trim(),
    exercises: planExercises
      .filter(ex => ex.sets.length > 0)
      .map(ex => ({ ...ex, sets: ex.sets.map(normalizePlanSet) })),
  }), [name, planExercises]);

  return {
    name,
    setName,
    planExercises,
    addSet,
    removeSet,
    updateSet,
    removeExercise,
    canSave,
    buildPlan,
    createId,
  };
}
