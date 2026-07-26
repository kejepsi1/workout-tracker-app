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
  saveSession: (session: Omit<WorkoutSession, 'planId'>) => void;
  addPendingExercise: (exercise: Exercise) => void;
  removePendingExercise: (index: number) => void;
  clearPending: () => void;
  setPendingFromPlan: (plan: TrainingPlan) => void;
  deleteSession: (id: string) => void;
}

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

        if (storedPlans) setPlans(JSON.parse(storedPlans));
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

  const setPendingFromPlan = useCallback((plan: TrainingPlan) => {
    const planExercises = plan.exerciseIds
      .map(id => EXERCISE_LIBRARY.find(e => e.id === id))
      .filter((e): e is Exercise => !!e);
    setPendingExercises(planExercises);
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
      saveSession,
      deleteSession,
      addPendingExercise,
      removePendingExercise,
      clearPending,
      setPendingFromPlan,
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
