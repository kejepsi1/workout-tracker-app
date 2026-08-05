import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
  formatSetValues,
  getPrimarySetField,
  getSetFieldUnits,
  getSetFields,
  SET_FIELD_BEST_LABELS,
  toDisplaySetValue,
} from "../../constants/exercise-fields";
import { BorderRadius, Colors, SetEntry, Spacing } from "../../constants/theme";
import { useSettings } from "../../hooks/use-settings";
import { useWorkout } from "../../hooks/use-workout";

interface HistoryEntry {
  sessionId: string;
  date: string;
  sets: SetEntry[];
}

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { exercises, sessions } = useWorkout();
  const { settings } = useSettings();
  const weightUnit = settings.weightUnit;

  const exerciseInfo = exercises.find(e => e.id === id);
  // The exercise's category decides both what a set is measured in and which of
  // those measurements a personal best is taken from.
  const fields = getSetFields(exerciseInfo?.category);
  const bestField = getPrimarySetField(exerciseInfo?.category);

  // Every session-exercise entry across all sessions that logged this exact
  // exercise, matched by id (not name - more robust than the name-based
  // matching used for the Max Clean/Squat stats on the History dashboard).
  // `sessions` is already newest-first, so this list stays newest-first too.
  const history = useMemo(() => {
    const entries: HistoryEntry[] = [];
    for (const session of sessions) {
      for (const sessionEx of session.exercises) {
        if (sessionEx.exerciseId === id) {
          entries.push({ sessionId: session.id, date: session.date, sets: sessionEx.sets });
        }
      }
    }
    return entries;
  }, [sessions, id]);

  // Taken over the stored (kg) values and converted once at the end rather than
  // per set: converting first would round every candidate before comparing
  // them, and rounding is not order-preserving at the tenth. Comparison is
  // monotonic under conversion, so the winner is the same either way.
  const bestValue = useMemo(() => {
    let max = 0;
    for (const entry of history) {
      for (const set of entry.sets) {
        const val = set[bestField];
        if (val && val > max) max = val;
      }
    }
    return max;
  }, [history, bestField]);

  if (!exerciseInfo) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Exercise not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: exerciseInfo.name }} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{exerciseInfo.name}</Text>
          <View style={styles.muscleTags}>
            <Text style={styles.primaryMuscle}>{exerciseInfo.primaryMuscle}</Text>
            {exerciseInfo.secondaryMuscles.map(m => (
              <Text key={m} style={styles.secondaryMuscle}>{m}</Text>
            ))}
          </View>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statValue}>
            {bestValue > 0
              ? `${toDisplaySetValue(bestField, bestValue, weightUnit)}${getSetFieldUnits(weightUnit)[bestField]}`
              : '—'}
          </Text>
          <Text style={styles.statLabel}>
            {SET_FIELD_BEST_LABELS[bestField]}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Description</Text>
          {exerciseInfo.instructions.length > 0 ? (
            <View style={styles.instructionsCard}>
              {exerciseInfo.instructions.map((step, idx) => (
                <View key={idx} style={styles.instructionRow}>
                  <Text style={styles.instructionNumber}>{idx + 1}</Text>
                  <Text style={styles.instructionText}>{step}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No description available for this exercise.</Text>
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>History ({history.length})</Text>
          {history.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>You haven&apos;t logged this exercise yet.</Text>
            </View>
          ) : (
            history.map((entry, idx) => (
              <View key={`${entry.sessionId}-${idx}`} style={styles.historyCard}>
                <Text style={styles.historyDate}>
                  {new Date(entry.date).toLocaleDateString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
                {entry.sets.map((set, setIdx) => (
                  <View key={set.id} style={styles.setRow}>
                    <Text style={styles.setNumber}>{setIdx + 1}</Text>
                    <Text style={styles.setValue}>
                      {formatSetValues(set, fields, weightUnit)}
                    </Text>
                    {set.isCompleted && (
                      <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
                    )}
                  </View>
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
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
  errorText: {
    color: Colors.error,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
  },
  muscleTags: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  primaryMuscle: {
    color: Colors.primary,
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  secondaryMuscle: {
    color: Colors.textSecondary,
    fontSize: 12,
    textTransform: 'uppercase',
  },
  statCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    marginBottom: Spacing.xl,
  },
  statValue: {
    color: Colors.primary,
    fontSize: 28,
    fontWeight: 'bold',
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 13,
    marginTop: 4,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Spacing.md,
  },
  instructionsCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  instructionRow: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  instructionNumber: {
    color: Colors.primary,
    fontWeight: 'bold',
    width: 24,
  },
  instructionText: {
    color: Colors.text,
    fontSize: 15,
    flex: 1,
    lineHeight: 21,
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
  historyCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.sm,
  },
  historyDate: {
    color: Colors.textSecondary,
    fontSize: 12,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: Spacing.sm,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 3,
    gap: Spacing.sm,
  },
  setNumber: {
    width: 20,
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  setValue: {
    color: Colors.text,
    fontSize: 15,
    flex: 1,
  },
});
