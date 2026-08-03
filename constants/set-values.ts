import { PlanSet } from './theme';

/**
 * The single definition of "this set value hasn't been filled in".
 *
 * Weight / reps / duration are all optional on `SetEntry` and `PlanSet`, and
 * the app treats a missing value and a literal `0` identically: neither is
 * meaningful work, both render as "-", and both are eligible to be replaced by
 * a historical suggestion. Keeping that judgement in one place stops the
 * plan editor, the active workout and the inputs from disagreeing about it.
 */
export const isEmptySetValue = (value?: number | null): boolean =>
  value === undefined || value === null || value === 0;

/**
 * Drops empty numeric fields from a plan's target set before it is persisted,
 * so a stored plan never carries a meaningless `0` that would later be mistaken
 * for a deliberate target of zero and block the history lookup.
 */
export const normalizePlanSet = (set: PlanSet): PlanSet => ({
  id: set.id,
  ...(isEmptySetValue(set.weight) ? {} : { weight: set.weight }),
  ...(isEmptySetValue(set.reps) ? {} : { reps: set.reps }),
  ...(isEmptySetValue(set.duration) ? {} : { duration: set.duration }),
  ...(isEmptySetValue(set.distance) ? {} : { distance: set.distance }),
});
