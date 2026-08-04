import { getSetFields, SetField, SetValues } from '../constants/exercise-fields';
import { Exercise, SessionExercise, SetEntry, WorkoutSession } from '../constants/theme';
import { roundToPlate } from './warmup-calculator';

/**
 * Fake training history, for the Developer Menu.
 *
 * Pure and dependency-free apart from the app's types: no React, no storage,
 * no randomness beyond `Math.random`. The caller decides what to do with the
 * sessions - this module never touches state.
 *
 * The one hard requirement is that every generated `exerciseId` resolves in the
 * library the caller passed in. History, the exercise detail screen and the
 * "suggest last session's numbers" lookup all dereference that id, so an
 * invented one turns the dashboard into a crash rather than a test fixture.
 */

/** How far back generated sessions are spread. */
const DAYS_OF_HISTORY = 30;

const DAY_MS = 24 * 60 * 60 * 1000;

/** Exercises per generated session, and sets per generated exercise. */
const EXERCISES_PER_SESSION = { min: 3, max: 5 };
const SETS_PER_EXERCISE = { min: 3, max: 5 };
/** Session length, in minutes. */
const SESSION_MINUTES = { min: 35, max: 80 };

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

// Prefixed so a session that turns up in a bug report is instantly identifiable
// as generated rather than logged.
const createId = () => `mock_${Math.random().toString(36).substring(2, 9)}`;

/**
 * A plausible value for each loggable field.
 *
 * Keyed by `SetField` rather than branched on the exercise's type, so a new
 * field can only be added by giving it a generator here - the same reason
 * `constants/exercise-fields.ts` keeps its labels and units in Records.
 */
const SET_FIELD_GENERATORS: Record<SetField, () => number> = {
  // Snapped to loadable plates, like every other weight the app produces.
  weight: () => roundToPlate(randomInt(20, 140)),
  reps: () => randomInt(3, 12),
  // Whole seconds and one decimal of a km, per SET_FIELD_ALLOWS_DECIMAL.
  duration: () => randomInt(30, 300),
  distance: () => randomInt(10, 100) / 10,
};

/** Draws `howMany` distinct exercises, or the whole library if it is smaller. */
const pickExercises = (exercises: Exercise[], howMany: number): Exercise[] => {
  const pool = [...exercises];
  const picked: Exercise[] = [];

  while (picked.length < howMany && pool.length > 0) {
    picked.push(...pool.splice(randomInt(0, pool.length - 1), 1));
  }

  return picked;
};

/**
 * Sets for one exercise, in the columns that exercise actually logs.
 *
 * `getSetFields` is the single source of truth for those columns, so a stretch
 * gets a hold time and a plyometric gets bare reps. Generating weight+reps for
 * everything would render as "-" everywhere else in the app, since the session
 * views filter each set down to its category's fields.
 */
const generateSessionExercise = (exercise: Exercise): SessionExercise => {
  const fields = getSetFields(exercise.category);

  // One working value per field, decided once: a real session is five sets at
  // the same weight, not five unrelated numbers.
  const working = fields.reduce<SetValues>((values, field) => {
    values[field] = SET_FIELD_GENERATORS[field]();
    return values;
  }, {});

  return {
    id: createId(),
    exerciseId: exercise.id,
    sets: Array.from({ length: randomInt(SETS_PER_EXERCISE.min, SETS_PER_EXERCISE.max) }, (_, index) => {
      const set: SetEntry = { ...working, id: createId(), isCompleted: true };

      // Reps drift down as the session wears on; a weight or a hold time
      // stays put. Never below 1 - an empty value is `undefined`, not 0.
      if (set.reps !== undefined) {
        set.reps = Math.max(1, set.reps - Math.floor(index / 2));
      }

      return set;
    }),
  };
};

/**
 * A date `index` slots back from now, inside the history window.
 *
 * Always in the past, and one slot per session so two never land on the same
 * evening. index 0 is the most recent, which makes the returned array
 * newest-first - the order the rest of the app requires of `sessions`.
 */
const sessionDate = (index: number, count: number): string => {
  const slotMs = (DAYS_OF_HISTORY * DAY_MS) / count;
  // A random offset within the slot, so the cadence isn't suspiciously exact.
  return new Date(Date.now() - (index * slotMs + Math.random() * slotMs)).toISOString();
};

/**
 * Builds `count` completed sessions from the exercises passed in.
 *
 * Returns an empty array for input it can't work with, matching
 * `generateWarmupSets` next door: callers treat "no sessions" as the single
 * invalid-input signal rather than validating separately.
 *
 * Sessions are left without a `planId` - they stand for ad-hoc training, and
 * pointing at a plan that may not exist is exactly the dangling reference this
 * module is careful to avoid.
 */
export function generateMockSessions(exercises: Exercise[], count: number = 10): WorkoutSession[] {
  if (exercises.length === 0 || count <= 0) return [];

  return Array.from({ length: count }, (_, index) => ({
    id: createId(),
    date: sessionDate(index, count),
    duration: randomInt(SESSION_MINUTES.min, SESSION_MINUTES.max) * 60,
    exercises: pickExercises(
      exercises,
      randomInt(EXERCISES_PER_SESSION.min, EXERCISES_PER_SESSION.max)
    ).map(generateSessionExercise),
  }));
}
