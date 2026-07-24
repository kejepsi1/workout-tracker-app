import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useWorkout } from "../../hooks/use-workout";
import { Colors, Spacing, BorderRadius } from "../../constants/theme";
import { Ionicons } from "@expo/vector-icons";

export default function WorkoutDetail() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { sessions, plans, exercises } = useWorkout();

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
              <Text style={styles.exerciseName}>{exerciseInfo?.name || 'Exercise'}</Text>
              
              <View style={styles.setsTable}>
                {sessionEx.sets.map((set, setIdx) => (
                  <View key={set.id} style={styles.setRow}>
                    <Text style={styles.setNumber}>{setIdx + 1}</Text>
                    <View style={styles.setDetails}>
                      {exerciseInfo?.type === 'cardio' ? (
                        <Text style={styles.setValue}>{set.duration || 0}s x {set.reps || 0}</Text>
                      ) : (
                        <Text style={styles.setValue}>{set.weight || 0}kg x {set.reps || 0}</Text>
                      )}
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
  exerciseName: {
    color: Colors.primary,
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: Spacing.sm,
  },
  setsTable: {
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
});
