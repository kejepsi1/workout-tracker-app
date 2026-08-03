import { isEmptySetValue } from './set-values';
import { SetEntry } from './theme';

/** The set fields a user can actually log a number into. */
export type SetField = 'weight' | 'reps' | 'duration' | 'distance';

/** A set stripped down to just its numeric fields. */
export type SetValues = Pick<SetEntry, SetField>;

export const SET_FIELD_LABELS: Record<SetField, string> = {
  weight: 'Weight (kg)',
  reps: 'Reps',
  duration: 'Time (sec)',
  distance: 'Distance (km)',
};

export const SET_FIELD_UNITS: Record<SetField, string> = {
  weight: 'kg',
  reps: '',
  duration: 's',
  distance: 'km',
};

// Headline for the personal-best stat, keyed on the exercise's primary field.
export const SET_FIELD_BEST_LABELS: Record<SetField, string> = {
  weight: 'Heaviest Weight Logged',
  reps: 'Most Reps Logged',
  duration: 'Longest Set Logged',
  distance: 'Furthest Distance Logged',
};

// Weights come in 2.5kg plates and distances in fractions of a km; reps and
// seconds are always whole numbers.
export const SET_FIELD_ALLOWS_DECIMAL: Record<SetField, boolean> = {
  weight: true,
  reps: false,
  duration: false,
  distance: true,
};

// Which fields are worth logging for each `category` in exercise-library.json.
// Keys must be lower-case: getSetFields() normalizes before looking up.
//
// The dataset's categories are: strength, stretching, plyometrics, powerlifting,
// olympic weightlifting, strongman and cardio. The three left out here
// (olympic weightlifting, strongman, and anything a future dataset adds) fall
// through to DEFAULT_SET_FIELDS, which is the right answer for them anyway.
const CATEGORY_SET_FIELDS: Record<string, SetField[]> = {
  strength: ['weight', 'reps'],
  powerlifting: ['weight', 'reps'],
  cardio: ['duration', 'distance'],
  stretching: ['duration'],
  plyometrics: ['reps'],
};

export const DEFAULT_SET_FIELDS: SetField[] = ['weight', 'reps'];

/**
 * The fields to suggest, render and validate for an exercise.
 *
 * This is the single source of truth for "what does a set of this exercise
 * look like" - the active workout, the plan editor and the session detail
 * view all read it, so a category can never mean different things on
 * different screens.
 */
export const getSetFields = (category?: string): SetField[] =>
  CATEGORY_SET_FIELDS[category?.trim().toLowerCase() ?? ''] ?? DEFAULT_SET_FIELDS;

/**
 * Whether a progressive warm-up ramp makes sense for this exercise.
 *
 * Derived from the field map rather than listing categories here, per the rule
 * that a category's behaviour is decided in one place: an exercise warrants
 * warm-up sets exactly when it is loaded and counted in reps. That covers
 * strength, powerlifting, olympic weightlifting, strongman and any future
 * category that falls through to DEFAULT_SET_FIELDS - and correctly excludes
 * cardio and stretching (no weight) and plyometrics (reps only).
 */
export const supportsWarmupSets = (category?: string): boolean => {
  const fields = getSetFields(category);
  return fields.includes('weight') && fields.includes('reps');
};

/**
 * The field a personal best is measured in - the first column of the exercise,
 * i.e. weight for a lift, time for a stretch, reps for a jump.
 */
export const getPrimarySetField = (category?: string): SetField => getSetFields(category)[0];

/**
 * Copies across only the fields the category actually logs, so a suggestion
 * pulled from history can't carry a stale weight into a stretching set.
 */
export const pickSetFields = (source: Partial<SetValues>, fields: SetField[]): SetValues =>
  fields.reduce<SetValues>((values, field) => {
    values[field] = source[field];
    return values;
  }, {});

/** Human-readable summary of a logged set, e.g. "100kg × 5" or "600s × 2.5km". */
export const formatSetValues = (source: Partial<SetValues>, fields: SetField[]): string => {
  const parts = fields
    .filter(field => !isEmptySetValue(source[field]))
    .map(field => `${source[field]}${SET_FIELD_UNITS[field]}`);
  return parts.length > 0 ? parts.join(' × ') : '-';
};
