import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { Exercise, TrainingPlan, WorkoutSession } from '../constants/theme';
import { EXERCISE_LIBRARY } from './use-workout-store';

interface WorkoutContextType {
  exercises: Exercise[];
  plans: TrainingPlan[];
  sessions: WorkoutSession[];
  pendingExercises: Exercise[];
  addPlan: (plan: TrainingPlan) => void;
  saveSession: (session: WorkoutSession) => void;
  addPendingExercise: (exercise: Exercise) => void;
  removePendingExercise: (id: string) => void;
  clearPending: () => void;
  setPendingFromPlan: (plan: TrainingPlan) => void;
}

const WorkoutContext = createContext<WorkoutContextType | undefined>(undefined);

export function WorkoutProvider({ children }: { children: ReactNode }) {
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [pendingExercises, setPendingExercises] = useState<Exercise[]>([]);

  const addPlan = useCallback((plan: TrainingPlan) => {
    setPlans(prev => [...prev, plan]);
    setPendingExercises([]);
  }, []);

  const saveSession = useCallback((session: WorkoutSession) => {
    setSessions(prev => [session, ...prev]);
    setPendingExercises([]);
  }, []);

  const addPendingExercise = useCallback((exercise: Exercise) => {
    setPendingExercises(prev => [...prev, exercise]);
  }, []);

  const removePendingExercise = useCallback((id: string) => {
    setPendingExercises(prev => prev.filter((_, index) => {
      // In a real app we might want to remove by index if same exercise is allowed twice
      const foundIndex = prev.findIndex(e => e.id === id);
      return foundIndex !== index;
    }));
  }, []);

  const clearPending = useCallback(() => {
    setPendingExercises([]);
  }, []);

  const setPendingFromPlan = useCallback((plan: TrainingPlan) => {
    const planExercises = plan.exerciseIds
      .map(id => EXERCISE_LIBRARY.find(e => e.id === id))
      .filter((e): e is Exercise => !!e);
    setPendingExercises(planExercises);
  }, []);

  return (
    <WorkoutContext.Provider value={{
      exercises: EXERCISE_LIBRARY,
      plans,
      sessions,
      pendingExercises,
      addPlan,
      saveSession,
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
