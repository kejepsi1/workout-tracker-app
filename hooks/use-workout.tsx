import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ActiveWorkoutState, Exercise, TrainingPlan, WorkoutSession } from '../constants/theme';
import { mergeCloudData, pullCloudData, pushLocalDataToCloud } from '../services/cloud-sync';
import { useAuth } from './use-auth';
import { EXERCISE_LIBRARY } from './use-workout-store';

const STORAGE_KEYS = {
  PLANS: '@workout_tracker_plans',
  SESSIONS: '@workout_tracker_sessions',
  SYNC: '@workout_tracker_sync',
};

// Which account the on-device cache belongs to, and when it last reached the
// cloud. The `userId` half is what makes account switching safe - without it,
// signing in as someone else merges the previous user's workouts into their
// data and then pushes them up.
interface SyncState {
  userId: string;
  lastSyncedAt: string;
}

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
  /** ISO timestamp of the last successful push, or null if this account has never synced. */
  lastSyncedAt: string | null;
  /** Pushes the current plans and sessions. No-op when signed out. */
  syncData: () => Promise<void>;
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
  // Renamed on destructure: this provider has its own `isLoaded` for AsyncStorage.
  const { user } = useAuth();
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [pendingExercises, setPendingExercises] = useState<Exercise[]>([]);
  const [activePlanId, setActivePlanId] = useState<string | null>(null);
  const [activeWorkout, setActiveWorkout] = useState<ActiveWorkoutState | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [syncState, setSyncState] = useState<SyncState | null>(null);

  // Bumped by requestSync() to schedule a push; see the trigger effect below.
  const [syncToken, setSyncToken] = useState(0);
  // Guards against overlapping pushes resolving out of order and walking
  // `lastSyncedAt` backwards. A sync arriving mid-flight sets the pending flag
  // instead, and is re-requested once the current one lands.
  const isSyncingRef = useRef(false);
  const pendingSyncRef = useRef(false);
  // The account we have already pulled for, so the initial pull runs once per
  // sign-in rather than on every render this effect's deps happen to change.
  const pulledForUserRef = useRef<string | null>(null);

  // Only surfaced when the cached timestamp belongs to the signed-in account -
  // otherwise a previous user's sync time would show as this user's.
  const lastSyncedAt = syncState && syncState.userId === user?.id ? syncState.lastSyncedAt : null;

  // Load data on mount
  useEffect(() => {
    const loadData = async () => {
      try {
        const [storedPlans, storedSessions, storedSync] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.PLANS),
          AsyncStorage.getItem(STORAGE_KEYS.SESSIONS),
          AsyncStorage.getItem(STORAGE_KEYS.SYNC),
        ]);

        if (storedPlans) setPlans(migratePlans(JSON.parse(storedPlans)));
        if (storedSessions) setSessions(JSON.parse(storedSessions));
        if (storedSync) setSyncState(JSON.parse(storedSync));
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

  const persistSyncState = useCallback(async (next: SyncState) => {
    setSyncState(next);
    await AsyncStorage.setItem(STORAGE_KEYS.SYNC, JSON.stringify(next));
  }, []);

  /** Aggregates the current data and pushes it. Safe to call when signed out - it does nothing. */
  const syncData = useCallback(async () => {
    if (!user?.id) return;

    if (isSyncingRef.current) {
      // Coalesce: re-run once with the newest data rather than queueing a
      // second push that could land out of order.
      pendingSyncRef.current = true;
      return;
    }

    isSyncingRef.current = true;
    try {
      const backup = await pushLocalDataToCloud(user.id, { plans, sessions });
      await persistSyncState({ userId: user.id, lastSyncedAt: backup.lastSyncedAt });
    } catch (e) {
      // Backups are best-effort: a failed push must never block the local write
      // that triggered it, so this is logged rather than surfaced.
      console.error('Cloud sync failed', e);
    } finally {
      isSyncingRef.current = false;
      if (pendingSyncRef.current) {
        pendingSyncRef.current = false;
        setSyncToken(t => t + 1);
      }
    }
  }, [user?.id, plans, sessions, persistSyncState]);

  const requestSync = useCallback(() => setSyncToken(t => t + 1), []);

  // Push trigger.
  //
  // `syncToken` is the ONLY dependency on purpose - this is a trigger, not a
  // subscription. `plans`/`sessions` here would fire a spurious push the moment
  // loadData() hydrates them from storage. The bump is batched into the same
  // render as the state change that requested it, so `syncData`'s closure
  // already holds the new data by the time this runs.
  useEffect(() => {
    if (syncToken === 0) return; // never on mount
    void syncData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [syncToken]);

  // Initial pull, once per signed-in account.
  //
  // Gated on `isLoaded` as well as the user: pulling before AsyncStorage has
  // been read would merge into empty state, and loadData would then overwrite
  // the result with the stored copy.
  useEffect(() => {
    const userId = user?.id;

    if (!userId) {
      // Signed out - allow the next sign-in to pull again.
      pulledForUserRef.current = null;
      return;
    }
    if (!isLoaded || pulledForUserRef.current === userId) return;
    pulledForUserRef.current = userId;

    const hydrateFromCloud = async () => {
      try {
        const remote = await pullCloudData(userId);
        // The cache belongs to whoever last synced on this device. If that is
        // someone else, merging would hand this user the previous account's
        // workouts and then push them up under this user's id.
        const isSameAccount = !syncState || syncState.userId === userId;

        if (remote) {
          const next = isSameAccount
            ? mergeCloudData({ plans, sessions }, remote)
            : { plans: remote.plans, sessions: remote.sessions };
          setPlans(next.plans);
          setSessions(next.sessions);
          await persistSyncState({ userId, lastSyncedAt: remote.lastSyncedAt });
        } else if (!isSameAccount) {
          // No remote record, and what is on the device belongs to another
          // account - start clean rather than adopting their history.
          setPlans([]);
          setSessions([]);
        }

        // Push the reconciled result, so anything created while signed out
        // reaches the cloud. Pushing never triggers a pull, so this can't loop.
        requestSync();
      } catch (e) {
        console.error('Failed to pull cloud data', e);
        // Let a later sign-in retry rather than stranding this account unsynced.
        pulledForUserRef.current = null;
      }
    };

    hydrateFromCloud();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, isLoaded]);

  // Each of these ends a discrete user action, which is why the sync hangs off
  // them rather than off `plans`/`sessions` changing: set-by-set edits during
  // an active workout live in `activeWorkout` and only land here on finish.
  const addPlan = useCallback((plan: TrainingPlan) => {
    setPlans(prev => [...prev, plan]);
    setPendingExercises([]);
    setActivePlanId(null);
    requestSync();
  }, [requestSync]);

  const updatePlan = useCallback((plan: TrainingPlan) => {
    setPlans(prev => prev.map(p => (p.id === plan.id ? plan : p)));
    setPendingExercises([]);
    requestSync();
  }, [requestSync]);

  const deletePlan = useCallback((id: string) => {
    setPlans(prev => prev.filter(p => p.id !== id));
    setPendingExercises([]);
    setActivePlanId(prev => (prev === id ? null : prev));
    requestSync();
  }, [requestSync]);

  const saveSession = useCallback((sessionData: Omit<WorkoutSession, 'planId'>) => {
    const session: WorkoutSession = {
      ...sessionData,
      planId: activePlanId || undefined,
    };
    setSessions(prev => [session, ...prev]);
    setPendingExercises([]);
    setActivePlanId(null);
    requestSync();
  }, [activePlanId, requestSync]);

  const deleteSession = useCallback((id: string) => {
    setSessions(prev => prev.filter(session => session.id !== id));
    requestSync();
  }, [requestSync]);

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
      lastSyncedAt,
      syncData,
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
