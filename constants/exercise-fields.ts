import { toDisplayWeight, toStorageWeight, WEIGHT_UNIT_SUFFIX } from '../utils/unit-conversion';
import { isEmptySetValue } from './set-values';
import { SetEntry, WeightUnit } from './theme';

/** The set fields a user can actually log a number into. */
export type SetField = 'weight' | 'reps' | 'duration' | 'distance';

/** A set stripped down to just its numeric fields. */
export type SetValues = Pick<SetEntry, SetField>;

/**
 * Column headers and unit suffixes, per display unit.
 *
 * Functions rather than the plain records these used to be: only `weight` moves
 * with the user's preference, but it moves on every screen that renders a set,
 * so the preference has to be threaded through here rather than each caller
 * patching a "kg" string of its own. Both tables are built once per unit, so the
 * returned object is a stable reference and safe in a hook dependency list.
 */
const SET_FIELD_LABELS_BY_UNIT: Record<WeightUnit, Record<SetField, string>> = {
  kg: buildLabels('kg'),
  lbs: buildLabels('lbs'),
};

const SET_FIELD_UNITS_BY_UNIT: Record<WeightUnit, Record<SetField, string>> = {
  kg: buildUnits('kg'),
  lbs: buildUnits('lbs'),
};

function buildLabels(weightUnit: WeightUnit): Record<SetField, string> {
  return {
    weight: `Weight (${WEIGHT_UNIT_SUFFIX[weightUnit]})`,
    reps: 'Reps',
    duration: 'Time (sec)',
    distance: 'Distance (km)',
  };
}

function buildUnits(weightUnit: WeightUnit): Record<SetField, string> {
  return {
    weight: WEIGHT_UNIT_SUFFIX[weightUnit],
    // Empty on purpose, so an inline summary reads "100kg × 5" and not
    // "100kg × 5 reps". A standalone readout has to add the word itself.
    reps: '',
    duration: 's',
    distance: 'km',
  };
}

export const getSetFieldLabels = (weightUnit: WeightUnit): Record<SetField, string> =>
  SET_FIELD_LABELS_BY_UNIT[weightUnit];

export const getSetFieldUnits = (weightUnit: WeightUnit): Record<SetField, string> =>
  SET_FIELD_UNITS_BY_UNIT[weightUnit];

/**
 * Stored value -> the number to render, for one field.
 *
 * Only `weight` is stored in a unit that differs from the displayed one;
 * reps, seconds and km are unit-agnostic and pass straight through.
 *
 * An empty value (`undefined`, `null` or `0`) is returned untouched rather than
 * converted. Feeding `undefined` to the converter would yield `NaN`, and
 * coercing it to `0` would turn a blank field into a deliberate-looking target -
 * which is the zeroes bug the whole `isEmptySetValue` convention exists to
 * prevent. The two wrappers below are the only places a set value crosses the
 * storage/display boundary.
 */
// Overloaded so a caller that already has a definite number (the plan editor,
// whose input always commits one) gets a `number` back and doesn't have to
// widen its own types to absorb an `undefined` that can't occur.
export function toDisplaySetValue(field: SetField, value: number, weightUnit: WeightUnit): number;
export function toDisplaySetValue(
  field: SetField,
  value: number | undefined,
  weightUnit: WeightUnit,
): number | undefined;
export function toDisplaySetValue(
  field: SetField,
  value: number | undefined,
  weightUnit: WeightUnit,
): number | undefined {
  if (field !== 'weight' || isEmptySetValue(value)) return value;
  return toDisplayWeight(value as number, weightUnit);
}

/** The number the user typed -> the value to store. Mirror of the above. */
export function toStorageSetValue(field: SetField, value: number, weightUnit: WeightUnit): number;
export function toStorageSetValue(
  field: SetField,
  value: number | undefined,
  weightUnit: WeightUnit,
): number | undefined;
export function toStorageSetValue(
  field: SetField,
  value: number | undefined,
  weightUnit: WeightUnit,
): number | undefined {
  if (field !== 'weight' || isEmptySetValue(value)) return value;
  return toStorageWeight(value as number, weightUnit);
}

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

/**
 * Human-readable summary of a logged set, e.g. "100kg × 5" or "600s × 2.5km".
 *
 * `source` holds stored values, so the weight is converted here as well as
 * labelled - swapping the suffix alone would print a kg number under an "lbs"
 * sign, which is worse than not offering the preference at all.
 */
export const formatSetValues = (
  source: Partial<SetValues>,
  fields: SetField[],
  weightUnit: WeightUnit,
): string => {
  const units = getSetFieldUnits(weightUnit);
  const parts = fields
    .filter(field => !isEmptySetValue(source[field]))
    .map(field => `${toDisplaySetValue(field, source[field], weightUnit)}${units[field]}`);
  return parts.length > 0 ? parts.join(' × ') : '-';
};
