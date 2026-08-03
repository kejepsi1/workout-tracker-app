import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { ActiveWorkoutState, Exercise, TrainingPlan, WorkoutSession } from '../constants/theme';
import { EXERCISE_LIBRARY } from './use-workout-store';

const STORAGE_KEYS = {
  PLANS: '@workout_tracker_plans',
  SESSIONS: '@workout_tracker_sessions',
};

interface WorkoutContextType {
  exercises: Exercise[];
  plans: TrainingPlan[];
  sessions: WorkoutSession[];
  pendingExercises: Exercise[];
  activePlanId: string | null;
  activeWorkout: ActiveWorkoutState | null;
  setActiveWorkout: React.Dispatch<React.SetStateAction<ActiveWorkoutState | null>>;
  addPlan: (plan: TrainingPlan) => void;
  updatePlan: (plan: TrainingPlan) => void;
  deletePlan: (id: string) => void;
  saveSession: (session: Omit<WorkoutSession, 'planId'>) => void;
  addPendingExercise: (exercise: Exercise) => void;
  removePendingExercise: (index: number) => void;
  clearPending: () => void;
  startPlan: (plan: TrainingPlan) => void;
  deleteSession: (id: string) => void;
}

// Plans persisted before detailed plans existed stored a flat `exerciseIds:
// string[]`. Rehydrate them into the current shape (one placeholder set per
// exercise) so old data keeps working instead of crashing on `.exercises`.
type LegacyTrainingPlan = Omit<TrainingPlan, 'exercises'> & {
  exercises?: TrainingPlan['exercises'];
  exerciseIds?: string[];
};

const createId = () => Math.random().toString(36).substring(2, 9);

const migratePlans = (stored: LegacyTrainingPlan[]): TrainingPlan[] =>
  stored.map(plan => ({
    id: plan.id,
    name: plan.name,
    exercises: plan.exercises ?? (plan.exerciseIds ?? []).map(exerciseId => ({
      id: createId(),
      exerciseId,
      // No targets to migrate - leave the set empty so the active workout
      // screen fills it in from history rather than showing a hardcoded 0.
      sets: [{ id: createId() }],
    })),
  }));

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [pendingExercises, setPendingExercises] = useState<Exercise[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutState | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedPlans, storedSessions] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.PLANS),
          AsyncStorage.getItem(STORAGE_KEYS.SESSIONS),
        ]);

        if (storedPlans) setPlans(migratePlans(JSON.parse(storedPlans)));
        if (storedSessions) setSessions(JSON.parse(storedSessions));
      } catch (e) {
        console.error('Failed to load data', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadData();
  }, []);

  // Save plans when they change
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEYS.PLANS, JSON.stringify(plans));
    }
  }, [isLoaded, plans]);

  // Save sessions when they change
  useEffect(() => {
    if (isLoaded) {
      AsyncStorage.setItem(STORAGE_KEYS.SESSIONS, JSON.stringify(sessions));
    }
  }, [isLoaded, sessions]);

  const addPlan = useCallback((plan: TrainingPlan) => {
    setPlans(prev => [...prev, plan]);
    setPendingExercises([]);
    setActivePlanId(null);
  }, []);

  const updatePlan = useCallback((plan: TrainingPlan) => {
    setPlans(prev => prev.map(p => (p.id === plan.id ? plan : p)));
    setPendingExercises([]);
  }, []);

  const deletePlan = useCallback((id: string) => {
    setPlans(prev => prev.filter(p => p.id !== id));
    setPendingExercises([]);
    setActivePlanId(prev => (prev === id ? null : prev));
  }, []);

  const saveSession = useCallback((sessionData: Omit<WorkoutSession, 'planId'>) => {
    const session: WorkoutSession = {
      ...sessionData,
      planId: activePlanId || undefined,
    };
    setSessions(prev => [session, ...prev]);
    setPendingExercises([]);
    setActivePlanId(null);
  }, [activePlanId]);

  const deleteSession = useCallback((id: string) => {
  setSessions(prev => prev.filter(session => session.id !== id));
}, []);

  const addPendingExercise = useCallback((exercise: Exercise) => {
    setPendingExercises(prev => [...prev, exercise]);
  }, []);

  const removePendingExercise = useCallback((index: number) => {
    setPendingExercises(prev => prev.filter((_, i) => i !== index));
  }, []);

  const clearPending = useCallback(() => {
    setPendingExercises([]);
    setActivePlanId(null);
  }, []);

  // Arms the next workout with a plan. The plan's predefined sets are read
  // straight off `plans` by active.tsx (via activePlanId), so nothing goes
  // through the pendingExercises buffer here - that would drop the targets.
  const startPlan = useCallback((plan: TrainingPlan) => {
    setPendingExercises([]);
    setActivePlanId(plan.id);
  }, []);

  return (
    <WorkoutContext.Provider value={{
      exercises: EXERCISE_LIBRARY,
      plans,
      sessions,
      pendingExercises,
      activePlanId,
      activeWorkout,
      setActiveWorkout,
      addPlan,
      updatePlan,
      deletePlan,
      saveSession,
      deleteSession,
      addPendingExercise,
      removePendingExercise,
      clearPending,
      startPlan,
    }}>
      {children}
    </WorkoutContext.Provider>
  );
}

export function useWorkout() {
  const context = useContext(WorkoutContext);
  if (context === undefined) {
    throw new Error('useWorkout must be used within a WorkoutProvider');
  }
  return context;
}
