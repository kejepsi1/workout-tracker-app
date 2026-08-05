/**
 * Progressive warm-up sets for a barbell lift.
 *
 * Still pure - no React and no storage - though no longer entirely free of app
 * types: it takes the user's display unit, because a ramp is only useful if the
 * numbers it produces are ones you can actually load, and what "loadable" means
 * depends on which plates are on the floor. Everything else it needs is the
 * working weight, so it stays trivially testable (the plan editor is the
 * obvious next caller).
 *
 * The unit boundary: `targetWeight` comes in as the user typed it, in their
 * *display* unit, and the returned `weight` is in **kg**, the canonical storage
 * unit - so a caller can drop the sets straight into a workout without
 * converting anything itself.
 */

import { WeightUnit } from '../constants/theme';
import { toStorageWeight } from './unit-conversion';

/** The smallest plate pair you can realistically load, in kg. */
export const PLATE_INCREMENT_KG = 2.5;

/**
 * The smallest plate pair you can realistically load, per unit.
 *
 * 2.5 kg and 5 lb are the standard small pairs on their respective platforms -
 * deliberately not conversions of one another (5 lb is ~2.27 kg), because the
 * point is to land on numbers that match the plates in front of the user, not
 * to agree across units. Both are exactly representable in binary floating
 * point, so neither can drift into 67.50000000000001 the way an increment of
 * 0.1 would.
 */
const PLATE_INCREMENTS: Record<WeightUnit, number> = {
  kg: PLATE_INCREMENT_KG,
  lbs: 5,
};

/** A generated warm-up set: what to load and how many reps to do with it. */
export interface WarmupSet {
  weight: number;
  reps: number;
}

// A standard ramp: high reps light to raise temperature, dropping to singles
// near the working weight to groove the movement without accruing fatigue.
const WARMUP_PROGRESSION: readonly { percentage: number; reps: number }[] = [
  { percentage: 0.5, reps: 10 },
  { percentage: 0.7, reps: 5 },
  { percentage: 0.8, reps: 3 },
  { percentage: 0.9, reps: 1 },
];

/**
 * Snaps a weight to something you can actually load, in the given unit.
 *
 * Defaults to kg, which is the unit of every weight the app stores. That keeps
 * the canonical case the one you get by saying nothing - a caller working in
 * storage units (utils/mock-data.ts) is already correct without naming a unit,
 * and only a caller working in display units has to say so.
 */
export const roundToPlate = (weight: number, unit: WeightUnit = 'kg'): number => {
  const increment = PLATE_INCREMENTS[unit];
  return Math.round(weight / increment) * increment;
};

/**
 * Builds the warm-up ramp for a working weight.
 *
 * `targetWeight` is in `unit` - the weight as the user typed it - and the
 * returned weights are in kg. The whole ramp is therefore computed in display
 * units and converted only on the way out, which is the point of the exercise:
 * an lbs lifter working up to 225 now ramps 115 / 160 / 180 / 205, every one of
 * them loadable, where converting to kg first and snapping to 2.5kg plates gave
 * 112 / 156.8 / 179.2 / 201.6 - numbers no lbs gym can make.
 *
 * Those are the numbers the user actually sees. Snapping in display units is
 * only half of what makes that true: the sets are stored in kg, where a clean
 * pound value is a recurring decimal, so they only survive the trip back to the
 * screen because utils/unit-conversion.ts keeps storage to a thousandth of a
 * kg. Coarsen that and this ramp silently returns to reading 114.9 / 159.9 /
 * 180.1 / 205.
 *
 * Returns an empty array for anything that isn't a positive, finite number, so
 * callers can treat "no sets" as the single invalid-input signal rather than
 * validating separately.
 *
 * Sets are dropped when rounding pushes them to nothing or all the way up to
 * the working weight - a "warm-up" at 100% of the target is not a warm-up, and
 * both only happen for very light targets where the ramp is meaningless anyway.
 * That comparison is made in display units, before conversion: `targetWeight`
 * is a display number, so checking a converted kg weight against it would be
 * comparing two different scales and would keep or drop the wrong sets.
 */
export function generateWarmupSets(targetWeight: number, unit: WeightUnit = 'kg'): WarmupSet[] {
  if (!Number.isFinite(targetWeight) || targetWeight <= 0) return [];

  return WARMUP_PROGRESSION
    .map(({ percentage, reps }) => ({
      displayWeight: roundToPlate(targetWeight * percentage, unit),
      reps,
    }))
    .filter(set => set.displayWeight > 0 && set.displayWeight < targetWeight)
    .map(({ displayWeight, reps }) => ({
      weight: toStorageWeight(displayWeight, unit),
      reps,
    }));
}
