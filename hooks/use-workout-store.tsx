import { Exercise, ExerciseType } from '../constants/theme';
// @ts-ignore - resolveJsonModule is enabled via expo/tsconfig.base, but if your
// editor complains, add `"resolveJsonModule": true` to tsconfig.json explicitly.
import rawExercises from '../constants/exercise-library.json';

// Shape of each entry in exercise-library.json (the public "free-exercise-db"
// style dataset), as distinct from this app's internal Exercise interface.
interface RawExercise {
  id: string;
  name: string;
  force?: string | null;
  level?: string;
  mechanic?: string | null;
  equipment?: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
}

// The dataset has no icon field, so derive a reasonable Ionicons name from
// equipment. `icon` isn't currently rendered anywhere in the app - this is
// just here so the field is populated and ready if a UI is built for it later.
const EQUIPMENT_ICON_MAP: Record<string, string> = {
  barbell: 'barbell-outline',
  dumbbell: 'barbell-outline',
  'e-z curl bar': 'barbell-outline',
  'body only': 'body-outline',
  machine: 'cog-outline',
  cable: 'fitness-outline',
  kettlebells: 'fitness-outline',
  bands: 'fitness-outline',
  'medicine ball': 'fitness-outline',
  'exercise ball': 'fitness-outline',
  'foam roll': 'fitness-outline',
  other: 'fitness-outline',
};
const DEFAULT_ICON = 'fitness-outline';

// ExerciseType is only 'strength' | 'cardio', but the dataset's `category`
// has more values (stretching, powerlifting, olympic weightlifting, strongman,
// plyometrics, etc). Only an exact "cardio" category maps to cardio; every
// other category collapses to 'strength'.
//
// `type` is the coarse strength/cardio split used for theming and the exercise
// library UI. Which *set fields* an exercise logs is decided by the finer
// `category` instead - see getSetFields() in constants/exercise-fields.ts.
function mapType(category: string): ExerciseType {
  return category?.toLowerCase() === 'cardio' ? 'cardio' : 'strength';
}

// Carried through verbatim apart from case/whitespace, so lookups keyed on it
// don't have to re-normalize at every call site.
function mapCategory(category?: string | null): string {
  return category?.trim().toLowerCase() || 'strength';
}

function mapIcon(equipment?: string | null): string {
  if (!equipment) return DEFAULT_ICON;
  return EQUIPMENT_ICON_MAP[equipment.toLowerCase()] ?? DEFAULT_ICON;
}

function mapExercise(raw: RawExercise): Exercise {
  return {
    id: raw.id,
    name: raw.name,
    type: mapType(raw.category),
    category: mapCategory(raw.category),
    icon: mapIcon(raw.equipment),
    // Interface only supports a single primary muscle - first entry wins.
    primaryMuscle: raw.primaryMuscles?.[0] ?? 'Other',
    secondaryMuscles: raw.secondaryMuscles ?? [],
    instructions: raw.instructions ?? [],
  };
}

export const EXERCISE_LIBRARY: Exercise[] = (rawExercises as RawExercise[]).map(mapExercise);
