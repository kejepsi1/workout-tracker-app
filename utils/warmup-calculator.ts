/**
 * Progressive warm-up sets for a barbell lift.
 *
 * Pure and dependency-free: no React, no storage, no app types. Everything it
 * needs is the working weight, which makes it trivially testable and reusable
 * (the plan editor is the obvious next caller).
 */

/** The smallest plate pair you can realistically load, in kg. */
export const PLATE_INCREMENT_KG = 2.5;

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
 * Snaps a weight to something you can actually load.
 *
 * Multiples of 2.5 are exactly representable in binary floating point, so this
 * can't drift into 67.50000000000001 the way rounding to, say, 0.1 would.
 */
export const roundToPlate = (weight: number): number =>
  Math.round(weight / PLATE_INCREMENT_KG) * PLATE_INCREMENT_KG;

/**
 * Builds the warm-up ramp for a working weight.
 *
 * Returns an empty array for anything that isn't a positive, finite number, so
 * callers can treat "no sets" as the single invalid-input signal rather than
 * validating separately.
 *
 * Sets are dropped when rounding pushes them to 0kg or all the way up to the
 * working weight - a "warm-up" at 100% of the target is not a warm-up, and both
 * only happen for very light targets where the ramp is meaningless anyway.
 */
export function generateWarmupSets(targetWeight: number): WarmupSet[] {
  if (!Number.isFinite(targetWeight) || targetWeight <= 0) return [];

  return WARMUP_PROGRESSION
    .map(({ percentage, reps }) => ({
      weight: roundToPlate(targetWeight * percentage),
      reps,
    }))
    .filter(set => set.weight > 0 && set.weight < targetWeight);
}
