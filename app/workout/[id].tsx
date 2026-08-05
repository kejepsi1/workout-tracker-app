import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { ExerciseNameLink } from "../../components/ExerciseNameLink";
import { formatSetValues, getSetFields } from "../../constants/exercise-fields";
import { BorderRadius, Colors, Spacing } from "../../constants/theme";
import { useSettings } from "../../hooks/use-settings";
import { useWorkout } from "../../hooks/use-workout";

export default function WorkoutDetail() {
  // Specify string type for params
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  
  // Extract deleteSession from our hook
  const { sessions, plans, exercises, deleteSession } = useWorkout();
  // The session was logged in kg whatever unit was on screen at the time, so
  // this renders it in whatever unit is on screen now.
  const { settings } = useSettings();

  const session = sessions.find(s => s.id === id);
  
  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Session not found</Text>
      </View>
    );
  }

  const planName = session.planId ? plans.find(p => p.id === session.planId)?.name : "Custom Workout";
  const dateStr = new Date(session.date).toLocaleDateString(undefined, { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    return `${mins} min`;
  };

  // Standard iOS UX: Ask for confirmation before a destructive action
  const handleDelete = () => {
    Alert.alert(
      "Delete Workout",
      "Are you sure you want to delete this workout? This action cannot be undone.",
      [
        { text: "Cancel", style: "cancel" },
        { 
          text: "Delete", 
          style: "destructive", // Renders red on iOS
          onPress: () => {
            deleteSession(session.id);
            router.back(); // Pop back to the existing Home screen (replace('/') was pushing a duplicate)
          } 
        }
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Workout Summary' }} />
      
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.dateText}>{dateStr}</Text>
          <Text style={styles.titleText}>{planName}</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Ionicons name="time-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.statValue}>{formatDuration(session.duration)}</Text>
            </View>
            <View style={styles.statItem}>
              <Ionicons name="barbell-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.statValue}>{session.exercises.length} Exercises</Text>
            </View>
          </View>
        </View>

        {session.exercises.map((sessionEx, idx) => {
          const exerciseInfo = exercises.find(e => e.id === sessionEx.exerciseId);
          return (
            <View key={`${sessionEx.id}-${idx}`} style={styles.exerciseCard}>
              <ExerciseNameLink exercise={exerciseInfo} style={styles.exerciseName} />

              <View style={styles.setsTable}>
                {sessionEx.sets.map((set, setIdx) => (
                  <View key={set.id} style={styles.setRow}>
                    <Text style={styles.setNumber}>{setIdx + 1}</Text>
                    <View style={styles.setDetails}>
                      <Text style={styles.setValue}>
                        {formatSetValues(set, getSetFields(exerciseInfo?.category), settings.weightUnit)}
                      </Text>
                    </View>
                    {set.isCompleted && (
                      <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
                    )}
                  </View>
                ))}
              </View>
            </View>
          );
        })}
      </ScrollView>

      {/* Footer pinned to the bottom of the screen */}
      <View style={styles.footer}>
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
          <Text style={styles.deleteButtonText}>Delete Workout</Text>
        </TouchableOpacity>
      </View>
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
  dateText: {
    color: Colors.textSecondary,
    fontSize: 14,
    textTransform: 'uppercase',
    fontWeight: '600',
    marginBottom: 4,
  },
  titleText: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.lg,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statValue: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
  exerciseCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  // Typography only - ExerciseNameLink owns the row layout, so the gap below
  // the name lives on setsTable instead.
  exerciseName: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: 'bold',
  },
  setsTable: {
    marginTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    paddingTop: Spacing.sm,
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  setNumber: {
    width: 30,
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  setDetails: {
    flex: 1,
  },
  setValue: {
    color: Colors.text,
    fontSize: 16,
  },
  footer: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl, // Extra padding for safe area on newer iPhones
    borderTopWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.background,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.error,
    gap: 8,
  },
  deleteButtonText: {
    color: Colors.error,
    fontSize: 16,
    fontWeight: '600',
  },
});