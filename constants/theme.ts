export const Colors = {
  background: '#000000',
  card: '#1C1C1E',
  text: '#FFFFFF',
  textSecondary: '#8E8E93',
  primary: '#A6FF00', // Neon Green for Strength
  secondary: '#FF2D55', // Neon Pink/Red for Cardio
  accent: '#0A84FF', // iOS Blue
  border: '#38383A',
  success: '#32D74B',
  error: '#FF453A',
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 20,
  xl: 24,
};

export type ExerciseType = 'strength' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;
  // Raw category straight from exercise-library.json ('strength', 'cardio',
  // 'stretching', 'plyometrics', 'powerlifting', 'olympic weightlifting',
  // 'strongman'). Deliberately a plain string rather than a union: the dataset
  // is external and may grow, and getSetFields() in constants/exercise-fields.ts
  // already falls back sensibly for any value it doesn't recognise.
  category: string;
  icon: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  instructions: string[]; // step-by-step description, sourced from exercise-library.json
}

export interface SetEntry {
  id: string;
  weight?: number; // for strength
  reps?: number; // for strength
  duration?: number; // for cardio (seconds)
  distance?: number; // for cardio (km)
  isCompleted: boolean;
}

export interface SessionExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
}

// A single target set inside a Training Plan. Mirrors SetEntry minus the
// runtime-only `isCompleted` flag - a plan describes what you intend to lift,
// not what you already lifted.
export interface PlanSet {
  id: string;
  weight?: number; // target for strength
  reps?: number; // target for strength
  duration?: number; // target for cardio (seconds)
  distance?: number; // target for cardio (km)
}

export interface PlanExercise {
  id: string;
  exerciseId: string;
  sets: PlanSet[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  exercises: PlanExercise[];
}

export interface WorkoutSession {
  id: string;
  date: string;
  duration: number; // seconds
  planId?: string;
  exercises: SessionExercise[];
}

// Which native provider issued the credential we signed in with.
export type AuthProviderId = 'apple' | 'google';

// The signed-in user, persisted to AsyncStorage by hooks/use-auth.tsx.
// Deliberately the smallest shape the UI needs - the identity token itself is
// never stored, it is exchanged with the backend and discarded.
export interface AuthUser {
  /** Stable subject id from the provider. Unique per provider, not globally. */
  id: string;
  /** Falls back to a placeholder: Apple only discloses a name on first consent. */
  name: string;
  /** May be an empty string - Apple's private relay can be declined. */
  email: string;
  provider: AuthProviderId;
}

// The unit weights are *displayed* in. Never the unit they are stored in -
// everything in AsyncStorage is canonically kg (see utils/unit-conversion.ts).
export type WeightUnit = 'kg' | 'lbs';

// User preferences, persisted to AsyncStorage by hooks/use-settings.tsx.
export interface Settings {
  /** Start a rest countdown automatically when a set is ticked off. */
  isRestTimerEnabled: boolean;
  /** Length of that countdown, in seconds. */
  restTimerDuration: number;
  /** Buzz the phone when the rest countdown reaches zero. */
  vibrateOnRestComplete: boolean;
  /** Pre-fill new sets from workout history instead of leaving them empty. */
  autoFillFromHistory: boolean;
  /**
   * Which unit weights are shown and typed in. A display preference only:
   * switching it reinterprets stored kg, it never rewrites them.
   */
  weightUnit: WeightUnit;
}

// The payload exchanged with the cloud backup service, and the shape stored
// under a user's remote record. `lastSyncedAt` is stamped by the service at
// push time, never by the caller - the server clock is the only one both
// devices agree on.
export interface CloudBackup {
  plans: TrainingPlan[];
  sessions: WorkoutSession[];
  lastSyncedAt: string; // ISO 8601
}

export type ActiveSetEntry = SetEntry & { _isSuggested?: boolean };

export type ActiveSessionExercise = Omit<SessionExercise, 'sets'> & { sets: ActiveSetEntry[] };

export interface ActiveWorkoutState {
  id: string;
  startTime: number;
  planId?: string;
  exercises: ActiveSessionExercise[];
}

// A swap requested from the exercise picker, waiting for the active workout to
// apply it. Its own buffer rather than a flag on `pendingExercises`: that one
// appends, and a swap replaces.
export interface PendingSwap {
  /** The SessionExercise being replaced - its position and id both survive. */
  sessionExerciseId: string;
  /** The exercise chosen to replace it. */
  exercise: Exercise;
}
