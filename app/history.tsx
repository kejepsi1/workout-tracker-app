import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ExerciseNameLink } from "../components/ExerciseNameLink";
import { getPrimarySetField, SET_FIELD_UNITS } from "../constants/exercise-fields";
import { isEmptySetValue } from "../constants/set-values";
import { BorderRadius, Colors, Exercise, Spacing, WorkoutSession } from "../constants/theme";
import { useWorkout } from "../hooks/use-workout";

/** How many personal records the dashboard lists before it stops. */
const TOP_LIFTS_SHOWN = 5;

// ---- Business logic (kept separate from the JSX below) ----

/** The heaviest weight ever logged for one exercise. */
interface MaxLift {
  /** The id the session logged, which is the identity these are grouped by. */
  exerciseId: string;
  /** Undefined when the library no longer carries that id - see the UI fallback. */
  exercise?: Exercise;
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

export default function HistoryDashboard() {
  const router = useRouter();
  const { sessions, plans, exercises } = useWorkout();

  const totalWorkouts = sessions.length;

  const maxLifts = useMemo(() => collectMaxLifts(sessions, exercises), [sessions, exercises]);

  // Already sorted heaviest-first, so the overall best is just the head.
  const heaviestLift = maxLifts[0];

  const getSessionTitle = (planId?: string) => {
    if (!planId) return "Custom Session";
    return plans.find(p => p.id === planId)?.name ?? "Custom Session";
  };

  // ---- UI ----

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: 'Training History' }} />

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
            {heaviestLift ? `${heaviestLift.weight}${SET_FIELD_UNITS.weight}` : '—'}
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
                  {lift.weight}{SET_FIELD_UNITS.weight}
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
