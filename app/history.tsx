import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ExerciseNameLink } from "../components/ExerciseNameLink";
import { getPrimarySetField, getSetFieldUnits, getSetFields } from "../constants/exercise-fields";
import { isEmptySetValue } from "../constants/set-values";
import {
  ActiveSetEntry,
  BorderRadius,
  Colors,
  Exercise,
  Spacing,
  WeightUnit,
  WorkoutSession,
} from "../constants/theme";
import { useSettings } from "../hooks/use-settings";
import { useWorkout } from "../hooks/use-workout";
import { toDisplayWeight, WEIGHT_UNIT_SUFFIX } from "../utils/unit-conversion";

/** How many personal records the dashboard lists before it stops. */
const TOP_LIFTS_SHOWN = 5;

/**
 * How many weeks the progression chart shows.
 *
 * Six rather than a longer run because the bars share one un-scrolled phone
 * width: past this, the columns get narrower than their own date labels.
 */
const WEEKS_SHOWN = 6;

/** Pixel height of a bar's track, i.e. the height of a week at the maximum. */
const CHART_TRACK_HEIGHT = 132;

/** So a small-but-real week still reads as a bar instead of as nothing. */
const MIN_VISIBLE_BAR_HEIGHT = 3;

/**
 * Width of the y-axis gutter. 40 rather than tighter because a tick can read
 * "15.4k" - about 30pt at fontSize 12 - and anything narrower ellipsizes the
 * number the axis exists to show.
 */
const AXIS_WIDTH = 40;

/**
 * Line height of a tick label, pinned rather than inherited.
 *
 * The axis alignment below positions ticks by arithmetic on this number, and
 * RN's default line height varies by platform and font - so it has to be
 * enforced on the style, not assumed.
 */
const AXIS_LABEL_LINE_HEIGHT = 14;

/**
 * Vertical band reserved at the top of every column for the tap-to-reveal
 * value.
 *
 * Reserved unconditionally, even though at most one column ever fills it: text
 * that appears on tap and takes up space on appearing would shove the whole
 * chart down by its own height on every tap.
 */
const TOOLTIP_SLOT_HEIGHT = Spacing.lg;

/**
 * Unit suffix for the tooltip readout, per series.
 *
 * Deliberately not `getSetFieldUnits` - that maps `reps` to an empty string on
 * purpose, so inline set summaries read "100kg × 5" rather than "100kg × 5
 * reps". A standalone readout needs the word.
 */
const volumeModeUnits = (weightUnit: WeightUnit): Record<VolumeMode, string> => ({
  tonnage: WEIGHT_UNIT_SUFFIX[weightUnit],
  plyoReps: 'reps',
});

// ---- Business logic (kept separate from the JSX below) ----

/** The heaviest weight ever logged for one exercise. */
interface MaxLift {
  /** The id the session logged, which is the identity these are grouped by. */
  exerciseId: string;
  /** Undefined when the library no longer carries that id - see the UI fallback. */
  exercise?: Exercise;
  /** In kg, the stored unit. Converted for display at the render site only. */
  weight: number;
}

/**
 * The heaviest weight logged for every exercise, grouped by `exerciseId`.
 *
 * Grouped by id and never by name. Display names are a property of the external
 * dataset: it holds "Power Clean", not "Power Cleans", and twelve distinct squat
 * variants - so matching on a hardcoded string silently found nothing and the
 * stats it fed read "—" for the life of the screen. An id is the only thing a
 * logged session and the library actually agree on.
 *
 * Scoped to exercises whose personal best is measured in weight, because the
 * result is a single list sorted by one number: a 300-second plank would
 * otherwise outrank a 140kg squat. An id the library has dropped falls through
 * `getSetFields`' default of weight + reps, so it is still counted here rather
 * than vanishing from a user's own history.
 *
 * Every set counts, ticked off or not - `exercises/[id].tsx` derives its
 * personal best the same way, and the two screens must never disagree about
 * what the same lifter's best lift was.
 */
function collectMaxLifts(sessions: WorkoutSession[], exercises: Exercise[]): MaxLift[] {
  const library = new Map(exercises.map(exercise => [exercise.id, exercise]));
  const bestByExerciseId = new Map<string, number>();

  for (const session of sessions) {
    for (const sessionEx of session.exercises) {
      if (getPrimarySetField(library.get(sessionEx.exerciseId)?.category) !== 'weight') continue;

      for (const set of sessionEx.sets) {
        // isEmptySetValue, not a truthiness check: a logged 0 is "not filled
        // in" everywhere else in the app and must not count as a lift here.
        if (isEmptySetValue(set.weight)) continue;

        const weight = set.weight as number;
        if (weight > (bestByExerciseId.get(sessionEx.exerciseId) ?? 0)) {
          bestByExerciseId.set(sessionEx.exerciseId, weight);
        }
      }
    }
  }

  return [...bestByExerciseId.entries()]
    .map(([exerciseId, weight]) => ({ exerciseId, exercise: library.get(exerciseId), weight }))
    .sort((a, b) => b.weight - a.weight);
}

/** Which of the two volume series the chart is currently showing. */
type VolumeMode = 'tonnage' | 'plyoReps';

/** One week's worth of training volume, in both of the units we track. */
interface WeeklyVolume {
  /** Local Monday of the week, `YYYY-MM-DD`. Identity and sort key. */
  weekStart: string;
  /** Sum of `weight x reps` over every logged set of a loaded exercise. */
  tonnage: number;
  /** Sum of `reps` over every logged set of a rep-only exercise. */
  plyoReps: number;
}

/** The two series, in the order the toggle shows them. */
const VOLUME_MODES: VolumeMode[] = ['tonnage', 'plyoReps'];

const volumeModeLabels = (weightUnit: WeightUnit): Record<VolumeMode, string> => ({
  tonnage: `Tonnage (${WEIGHT_UNIT_SUFFIX[weightUnit]})`,
  plyoReps: 'Plyometrics (Reps)',
});

/**
 * Whether an exercise's volume is measured as load moved.
 *
 * Derived from `getSetFields` rather than listing category strings here, per the
 * rule that a category's meaning is decided in exactly one place: an exercise is
 * a tonnage exercise exactly when it is loaded *and* counted in reps, which is
 * the only combination `weight x reps` is defined for. That covers strength,
 * powerlifting and olympic weightlifting - and, correctly, strongman plus any
 * category a future dataset adds, since those fall through to
 * DEFAULT_SET_FIELDS. An id the library has dropped falls through the same way,
 * so a trimmed dataset can't quietly erase volume from a user's own history
 * (`collectMaxLifts` above makes the same call for the same reason).
 */
const isTonnageExercise = (category?: string): boolean => {
  const fields = getSetFields(category);
  return fields.includes('weight') && fields.includes('reps');
};

/**
 * Whether an exercise's volume is measured as a plain rep count - reps tracked
 * with no load against them, which today is the `plyometrics` category. Kept
 * separate from tonnage on purpose: 120 box jumps and 4,000kg of squats are not
 * commensurable, and summing them into one number would let a jump session
 * vanish into the rounding error of a heavy squat day.
 */
const isRepVolumeExercise = (category?: string): boolean => {
  const fields = getSetFields(category);
  return fields.includes('reps') && !fields.includes('weight');
};

const pad2 = (n: number) => String(n).padStart(2, '0');

/** `YYYY-MM-DD` for a Date, read in **local** time. */
const toDateKey = (date: Date) =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

/** Parses a `YYYY-MM-DD` key back to local midnight. */
const fromDateKey = (key: string) => {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
};

/**
 * The Monday that owns a session's date, as a `YYYY-MM-DD` key.
 *
 * Deliberately local-time throughout. `new Date(iso)` resolves the stored
 * instant, but the *week* it belongs to is the one the user experienced -
 * bucketing off UTC would file a Sunday-evening session under the following
 * week for anyone east of Greenwich, while the session list two sections below
 * (which renders via `toLocaleDateString`) still showed it as Sunday. For the
 * same reason the week is stepped by date components rather than by adding
 * 7 * 24h of milliseconds, which drifts by an hour across a DST boundary.
 */
const toWeekKey = (date: Date) => {
  // getDay() is 0 for Sunday; shift so Monday is 0 and Sunday walks back 6.
  const offsetToMonday = (date.getDay() + 6) % 7;
  return toDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - offsetToMonday));
};

/** The week key `weeks` weeks after `key` (negative walks backwards). */
const shiftWeekKey = (key: string, weeks: number) => {
  const date = fromDateKey(key);
  return toDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + weeks * 7));
};

/**
 * A set counts toward volume only if it is work the user actually performed.
 *
 * Two independent guards:
 *  - `isCompleted` - the set was ticked off. Note this is stricter than
 *    `collectMaxLifts` above, which counts every logged set; see the note in
 *    the chart's footnote.
 *  - `_isSuggested` - a plan target or history pre-fill, never performed work.
 *    `handleFinish` already strips this flag before a session is persisted, so
 *    this is a defensive guard for sessions that predate that or that arrive
 *    through a cloud merge. `ActiveSetEntry` is `SetEntry` plus that optional
 *    flag, so a plain persisted `SetEntry` still satisfies the parameter.
 */
const isPerformedSet = (set: ActiveSetEntry) => set.isCompleted && !set._isSuggested;

/**
 * Training volume per week, oldest first, for the chart at the top of the screen.
 *
 * Both series are accumulated in a single pass so switching the toggle only
 * re-reads a field - it never re-walks history.
 *
 * The returned run is *contiguous*: weeks the user didn't train are emitted as
 * zeroes rather than skipped. Dropping them would put a March bar flush against
 * a June bar and read as two consecutive weeks, which is the one way a bar chart
 * can actively lie about progression. The run ends at the most recently trained
 * week (not at today's) so that a chart of an older training block still shows
 * that block instead of six empty columns, and starts no earlier than the first
 * week trained, so a brand-new user gets one bar and not five blanks.
 */
function collectWeeklyVolume(sessions: WorkoutSession[], exercises: Exercise[]): WeeklyVolume[] {
  const library = new Map(exercises.map(exercise => [exercise.id, exercise]));
  const byWeek = new Map<string, WeeklyVolume>();

  for (const session of sessions) {
    const date = new Date(session.date);
    // A malformed date can't be placed on a timeline; counting it would land it
    // in an "NaN-NaN-NaN" bucket and skew whichever series it belongs to.
    if (Number.isNaN(date.getTime())) continue;

    const weekStart = toWeekKey(date);
    let week = byWeek.get(weekStart);
    if (!week) {
      week = { weekStart, tonnage: 0, plyoReps: 0 };
      byWeek.set(weekStart, week);
    }

    for (const sessionEx of session.exercises) {
      const category = library.get(sessionEx.exerciseId)?.category;
      const tonnageExercise = isTonnageExercise(category);
      const repVolumeExercise = !tonnageExercise && isRepVolumeExercise(category);
      // Everything else - cardio, stretching - has no volume in either unit.
      if (!tonnageExercise && !repVolumeExercise) continue;

      for (const set of sessionEx.sets) {
        if (!isPerformedSet(set)) continue;

        if (tonnageExercise) {
          // isEmptySetValue, not truthiness: a logged 0 means "not filled in"
          // everywhere else in the app. Both fields are required here anyway -
          // multiplying through an undefined would poison the sum with NaN and
          // take the whole chart's scale with it.
          if (isEmptySetValue(set.weight) || isEmptySetValue(set.reps)) continue;
          week.tonnage += (set.weight as number) * (set.reps as number);
        } else {
          if (isEmptySetValue(set.reps)) continue;
          week.plyoReps += set.reps as number;
        }
      }
    }
  }

  if (byWeek.size === 0) return [];

  const trainedWeeks = [...byWeek.keys()].sort();
  const lastWeek = trainedWeeks[trainedWeeks.length - 1];
  const firstWeek = trainedWeeks[0];

  // Window the last WEEKS_SHOWN weeks, clamped so it never starts before the
  // user's first session. String comparison is a valid ordering here because
  // the keys are zero-padded YYYY-MM-DD.
  const windowStart = shiftWeekKey(lastWeek, -(WEEKS_SHOWN - 1));
  let cursor = windowStart > firstWeek ? windowStart : firstWeek;

  const weeks: WeeklyVolume[] = [];
  while (cursor <= lastWeek) {
    weeks.push(byWeek.get(cursor) ?? { weekStart: cursor, tonnage: 0, plyoReps: 0 });
    cursor = shiftWeekKey(cursor, 1);
  }

  return weeks;
}

/**
 * Compact form of a volume, for the y-axis ticks. Tonnage runs to five figures
 * within a week and a raw "12450" is wider than the axis gutter it has to sit
 * in. The decimal is dropped past 100k, where "100.0k" would overflow the
 * gutter that abbreviating was meant to fit inside.
 */
const formatVolume = (value: number) => {
  if (value < 1000) return String(Math.round(value));
  const thousands = value / 1000;
  return `${thousands >= 100 ? Math.round(thousands) : thousands.toFixed(1)}k`;
};

/**
 * Exact, unabbreviated readout for the tooltip, e.g. "15,400 kg".
 *
 * `value` arrives already in display units - the tonnage series is converted
 * once where it is computed, so everything downstream of that (this readout,
 * the y-axis ticks, the bar heights) is in one unit and needs no further maths.
 */
const formatExactVolume = (value: number, mode: VolumeMode, weightUnit: WeightUnit) =>
  `${Math.round(value).toLocaleString()} ${volumeModeUnits(weightUnit)[mode]}`;

/** Short label under a bar, e.g. "Aug 4" - the Monday the week started. */
const formatWeekLabel = (weekStart: string) =>
  fromDateKey(weekStart).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

export default function HistoryDashboard() {
  const router = useRouter();
  const { sessions, plans, exercises } = useWorkout();
  const { settings } = useSettings();
  const weightUnit = settings.weightUnit;
  const setFieldUnits = getSetFieldUnits(weightUnit);
  const volumeLabels = volumeModeLabels(weightUnit);

  const [volumeMode, setVolumeMode] = useState<VolumeMode>('tonnage');

  // Which column is showing its exact value. Survives a volumeMode switch on
  // purpose - the weeks are the same either way, only the unit changes.
  const [selectedWeekIndex, setSelectedWeekIndex] = useState<number | null>(null);

  const totalWorkouts = sessions.length;

  const maxLifts = useMemo(() => collectMaxLifts(sessions, exercises), [sessions, exercises]);

  // Already sorted heaviest-first, so the overall best is just the head.
  const heaviestLift = maxLifts[0];

  // Both series in one pass; the toggle below only picks which field to read.
  //
  // Tonnage is accumulated in kg (the unit every set is stored in) and
  // converted once here, at the boundary, so the peak, the axis ticks, the bar
  // heights and the tooltip all read the same already-converted number. Note
  // the *sum* is converted rather than each set: converting per set would round
  // to a tenth hundreds of times over and accumulate the error into the total.
  // `plyoReps` is deliberately untouched - a rep is a rep in either unit.
  const weeklyVolume = useMemo(
    () =>
      collectWeeklyVolume(sessions, exercises).map(week => ({
        ...week,
        tonnage: toDisplayWeight(week.tonnage, weightUnit),
      })),
    [sessions, exercises, weightUnit],
  );

  // The scale every bar is drawn against. Zero when the user has logged nothing
  // in *this* unit yet - guarded at every division below, since a 0 denominator
  // would render every bar NaN-high (which RN silently collapses to nothing).
  const peakVolume = useMemo(
    () => weeklyVolume.reduce((peak, week) => Math.max(peak, week[volumeMode]), 0),
    [weeklyVolume, volumeMode],
  );

  const getSessionTitle = (planId?: string) => {
    if (!planId) return "Custom Session";
    return plans.find(p => p.id === planId)?.name ?? "Custom Session";
  };

  // ---- UI ----

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Training History' }} />

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Weekly Progression</Text>

        {/* Its own control rather than a <Button />: Button owns one action per
            press with a single active look, whereas these two are a persistent
            either/or whose unselected half must stay visibly inert. */}
        <View style={styles.segmentedControl}>
          {VOLUME_MODES.map(mode => {
            const isSelected = mode === volumeMode;
            return (
              <TouchableOpacity
                key={mode}
                style={[styles.segment, isSelected && styles.segmentSelected]}
                onPress={() => setVolumeMode(mode)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <Text style={[styles.segmentText, isSelected && styles.segmentTextSelected]}>
                  {volumeLabels[mode]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {peakVolume === 0 ? (
          // Keyed off the selected series, not off `sessions`: a lifter who has
          // never touched plyometrics would otherwise flip to that tab and see a
          // blank frame. Scoped to "in the last N weeks" and never "yet",
          // because the chart's window is the last N *trained* weeks - a jump
          // block from April is real work this copy must not deny. Same
          // reasoning as the Personal Records empty state below: a bare
          // "nothing here" next to a nonzero workout count reads as lost data.
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>
              {volumeMode === 'tonnage'
                ? `No weight-based volume in the last ${WEEKS_SHOWN} weeks. Tonnage counts weight × reps on lifted exercises.`
                : `No plyometric volume in the last ${WEEKS_SHOWN} weeks. Rep counts appear here once you log exercises like box jumps.`}
            </Text>
          </View>
        ) : (
          <View style={styles.chartCard}>
            {/* Axis and bars are siblings in a flex-start row, so the axis's
                own top edge lines up with the top of every column - which is
                what lets the tick positions below be pure arithmetic. */}
            <View style={styles.chartBody}>
              {/* Ticks run top-down (peak, half, zero) because the axis is laid
                  out downward while the values it labels grow upward. */}
              <View style={styles.axis}>
                {[peakVolume, peakVolume / 2, 0].map(tick => (
                  <Text key={tick} style={styles.axisTick} numberOfLines={1}>
                    {formatVolume(tick)}
                  </Text>
                ))}
              </View>

              <View style={styles.chartRow}>
                {weeklyVolume.map((week, index) => {
                  const value = week[volumeMode];
                  // peakVolume > 0 is guaranteed in this branch, so the ratio is
                  // always finite; a true-zero week keeps its empty track.
                  const barHeight =
                    value > 0
                      ? Math.max(
                          MIN_VISIBLE_BAR_HEIGHT,
                          Math.round((value / peakVolume) * CHART_TRACK_HEIGHT),
                        )
                      : 0;
                  const isSelected = index === selectedWeekIndex;

                  return (
                    <Pressable
                      key={week.weekStart}
                      style={styles.chartColumn}
                      // Widens a ~32pt column to ~48pt. Neighbouring slops meet
                      // at the midpoint of the gap rather than overlapping.
                      hitSlop={{ left: Spacing.sm, right: Spacing.sm }}
                      // Re-tapping clears it: the tooltip has no other dismiss
                      // affordance, and tapping the lit column is where a user
                      // will reach for one.
                      onPress={() => setSelectedWeekIndex(isSelected ? null : index)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`Week of ${formatWeekLabel(week.weekStart)}, ${formatExactVolume(value, volumeMode, weightUnit)}`}
                    >
                      {/* Height is reserved whether or not this column is the
                          selected one - see TOOLTIP_SLOT_HEIGHT. The readout
                          itself is absolutely positioned so that "15,400 kg"
                          (~62pt) can overhang a ~32pt column instead of
                          wrapping; only one is ever on screen, so the
                          neighbours it laps over are empty. */}
                      <View style={styles.tooltipSlot}>
                        {isSelected ? (
                          <Text style={styles.tooltipText} numberOfLines={1}>
                            {formatExactVolume(value, volumeMode, weightUnit)}
                          </Text>
                        ) : null}
                      </View>
                      <View style={styles.chartTrack}>
                        <View
                          style={[
                            styles.chartBar,
                            { height: barHeight },
                            isSelected && styles.chartBarSelected,
                          ]}
                        />
                      </View>
                      {/* Two lines, not one: at six columns plus the axis a
                          375pt device leaves ~32pt per label, and
                          numberOfLines={1} would ellipsize every one of them to
                          "Aug…". Every label has the same "Mon D" shape, so
                          they all wrap at the same point and the rows stay
                          aligned. */}
                      <Text
                        style={[styles.chartLabel, isSelected && styles.chartLabelSelected]}
                        numberOfLines={2}
                      >
                        {formatWeekLabel(week.weekStart)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Text style={styles.chartFootnote}>
              {volumeMode === 'tonnage'
                ? 'Weight × reps across every completed set, by week. Tap a bar for its exact total.'
                : 'Total completed reps on rep-only exercises, by week. Tap a bar for its exact total.'}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{totalWorkouts}</Text>
          <Text style={styles.statLabel}>Total Workouts</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{maxLifts.length}</Text>
          <Text style={styles.statLabel}>Lifts Tracked</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {heaviestLift
              ? `${toDisplayWeight(heaviestLift.weight, weightUnit)}${setFieldUnits.weight}`
              : '—'}
          </Text>
          <Text style={styles.statLabel}>Heaviest Lift</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Records</Text>

        {maxLifts.length === 0 ? (
          <View style={styles.emptyCard}>
            {/* Says "weight-based" rather than just "lifts": a user training
                only core stability or plyometrics has logged real sessions,
                and a bare "no lifts yet" next to a nonzero workout count
                reads as lost data. Their bests live on /exercises/[id]. */}
            <Text style={styles.emptyText}>
              No weight-based lifts logged yet. Records for other exercises are on the exercise
              itself.
            </Text>
          </View>
        ) : (
          <>
            {maxLifts.slice(0, TOP_LIFTS_SHOWN).map(lift => (
              // Keyed by exerciseId, which is unique per row by construction -
              // the grouping collapsed every session onto one entry each.
              <View key={lift.exerciseId} style={styles.recordCard}>
                {/* The name owns the free space in its own column, so both
                    branches below lay out identically and a long name wraps
                    inside the row instead of crowding the weight. The flex
                    belongs here and not on the name itself - a caller style
                    carrying `flex` lands on ExerciseNameLink's inner Text. */}
                <View style={styles.recordNameColumn}>
                  {lift.exercise ? (
                    // Named exercises inside logged work are always links.
                    <ExerciseNameLink exercise={lift.exercise} style={styles.recordName} />
                  ) : (
                    // The dataset gets trimmed over time, so a session can hold
                    // an id the library no longer has. There is no name on the
                    // session to fall back to - SessionExercise is just an id
                    // and its sets - and nothing to drill into, so this is
                    // plain text rather than a link to a "not found" screen.
                    <Text style={[styles.recordName, styles.recordNameUnknown]} numberOfLines={2}>
                      Unknown Exercise
                    </Text>
                  )}
                </View>
                <Text style={styles.recordValue}>
                  {toDisplayWeight(lift.weight, weightUnit)}{setFieldUnits.weight}
                </Text>
              </View>
            ))}

            {maxLifts.length > TOP_LIFTS_SHOWN ? (
              <Text style={styles.recordsFooter}>
                Showing the {TOP_LIFTS_SHOWN} heaviest of {maxLifts.length} lifts tracked. Open an
                exercise to see its own record.
              </Text>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>All Sessions</Text>

        {/* `sessions` is maintained newest-first by the store (saveSession
            prepends, and both the cloud merge and the dev-menu injector
            re-sort), so this renders it as-is rather than re-sorting a list
            that is already in the right order. */}
        {sessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No workouts logged yet.</Text>
          </View>
        ) : (
          sessions.map(session => (
            <TouchableOpacity
              key={session.id}
              style={styles.sessionCard}
              onPress={() =>
                router.push({ pathname: '/workout/[id]', params: { id: session.id } })
              }
            >
              <View style={styles.sessionRow}>
                <View>
                  <Text style={styles.sessionDate}>
                    {new Date(session.date).toLocaleDateString(undefined, {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </Text>
                  <Text style={styles.sessionName}>{getSessionTitle(session.planId)}</Text>
                  <Text style={styles.sessionCount}>
                    {session.exercises.length} {session.exercises.length === 1 ? 'Exercise' : 'Exercises'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.border} />
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.xl,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
    alignItems: 'center',
  },
  statValue: {
    color: Colors.primary,
    fontSize: 20,
    fontWeight: 'bold',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 4,
    textAlign: 'center',
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.sm,
    borderWidth: 1,
    borderColor: Colors.border,
    // Insets the selected pill so its fill sits inside the track's border.
    padding: 2,
    marginBottom: Spacing.md,
  },
  segment: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    borderRadius: BorderRadius.sm - 2,
  },
  segmentSelected: {
    backgroundColor: Colors.primary,
  },
  segmentText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  segmentTextSelected: {
    // Black on the neon green, never Colors.text - white on #A6FF00 is
    // effectively unreadable.
    color: Colors.background,
    fontWeight: '600',
  },
  chartCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
  },
  chartBody: {
    flexDirection: 'row',
    // flex-start, so the axis and every column share a top edge and the tick
    // offsets below can be computed rather than eyeballed.
    alignItems: 'flex-start',
  },
  axis: {
    width: AXIS_WIDTH,
    // Spans the track plus one label's height, because `space-between` aligns
    // the outer ticks by their *edges* while they need to align by their
    // *centres*: the first tick's box starts at the top, so the box has to
    // start half a line early and end half a line late for the centres to land
    // on the track's top and bottom. Pulling the whole gutter up by half a line
    // (below) then puts those centres at exactly track top / middle / bottom.
    height: CHART_TRACK_HEIGHT + AXIS_LABEL_LINE_HEIGHT,
    marginTop: TOOLTIP_SLOT_HEIGHT - AXIS_LABEL_LINE_HEIGHT / 2,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: Spacing.xs,
  },
  axisTick: {
    color: Colors.textSecondary,
    fontSize: 12,
    // Pinned, not inherited: the offsets above are arithmetic on this number
    // and RN's default line height varies by platform and font.
    lineHeight: AXIS_LABEL_LINE_HEIGHT,
    fontVariant: ['tabular-nums'],
  },
  chartRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.md,
  },
  chartColumn: {
    flex: 1,
    alignItems: 'center',
  },
  tooltipSlot: {
    height: TOOLTIP_SLOT_HEIGHT,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tooltipText: {
    // Absolute with no insets: Yoga still places it by the slot's own
    // align/justify, but it no longer sizes the slot - which is what lets a
    // readout wider than its column overhang instead of wrapping.
    position: 'absolute',
    color: Colors.primary,
    fontSize: 13,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  chartTrack: {
    // Fixed-height track with the fill anchored to its bottom, so every
    // column's label sits on the same baseline no matter how short its bar is.
    height: CHART_TRACK_HEIGHT,
    alignSelf: 'stretch',
    justifyContent: 'flex-end',
  },
  chartBar: {
    backgroundColor: Colors.primary,
    borderRadius: BorderRadius.sm / 2,
    // Dimmed by default so the selected bar below reads as the lit one. A
    // chart where every bar is at full strength has nothing left to select
    // with.
    opacity: 0.55,
  },
  chartBarSelected: {
    opacity: 1,
  },
  chartLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: Spacing.sm,
    textAlign: 'center',
  },
  chartLabelSelected: {
    color: Colors.text,
    fontWeight: '600',
  },
  chartFootnote: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: Spacing.md,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  recordCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    marginBottom: Spacing.sm,
    minHeight: 44,
  },
  recordNameColumn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  recordName: {
    // Typography only - ExerciseNameLink owns its own row layout, so a `flex`
    // or a margin here would land on its inner Text and break the row.
    fontSize: 16,
    fontWeight: '500',
  },
  recordNameUnknown: {
    color: Colors.textSecondary,
    fontStyle: 'italic',
    // The link variant shrinks itself; this plain-text branch has to say so.
    flexShrink: 1,
  },
  recordValue: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
    fontVariant: ['tabular-nums'],
  },
  recordsFooter: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: Spacing.xs,
    marginLeft: Spacing.xs,
  },
  sessionCard: {
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  sessionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sessionDate: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginBottom: 2,
  },
  sessionName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  sessionCount: {
    color: Colors.primary,
    fontSize: 13,
    marginTop: 2,
  },
});
