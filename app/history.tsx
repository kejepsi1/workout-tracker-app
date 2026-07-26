import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { BorderRadius, Colors, Spacing } from "../constants/theme";
import { useWorkout } from "../hooks/use-workout";

// ---- Business logic (kept separate from the JSX below) ----

/**
 * Finds the heaviest weight ever logged for a set belonging to the exercise
 * with the given display name (e.g. "Power Cleans"). Returns 0 if the
 * exercise doesn't exist in the library or has never been logged with a set.
 */
function findMaxWeightForExercise(
  sessions: ReturnType<typeof useWorkout>["sessions"],
  exercises: ReturnType<typeof useWorkout>["exercises"],
  exerciseName: string
): number {
  const exerciseInfo = exercises.find(
    e => e.name.toLowerCase() === exerciseName.toLowerCase()
  );
  if (!exerciseInfo) return 0;

  let max = 0;
  for (const session of sessions) {
    for (const sessionEx of session.exercises) {
      if (sessionEx.exerciseId !== exerciseInfo.id) continue;
      for (const set of sessionEx.sets) {
        if (set.weight && set.weight > max) {
          max = set.weight;
        }
      }
    }
  }
  return max;
}

export default function HistoryDashboard() {
  const router = useRouter();
  const { sessions, plans, exercises } = useWorkout();

  const totalWorkouts = sessions.length;

  const maxClean = useMemo(
    () => findMaxWeightForExercise(sessions, exercises, "Power Cleans"),
    [sessions, exercises]
  );

  const maxSquat = useMemo(
    () => findMaxWeightForExercise(sessions, exercises, "Back Squats"),
    [sessions, exercises]
  );

  const sortedSessions = useMemo(
    () =>
      [...sessions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [sessions]
  );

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
          <Text style={styles.statValue}>{maxClean > 0 ? `${maxClean}kg` : '—'}</Text>
          <Text style={styles.statLabel}>Max Clean</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{maxSquat > 0 ? `${maxSquat}kg` : '—'}</Text>
          <Text style={styles.statLabel}>Max Squat</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>All Sessions</Text>

        {sortedSessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No workouts logged yet.</Text>
          </View>
        ) : (
          sortedSessions.map(session => (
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
