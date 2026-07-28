import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, Exercise, Spacing } from "../constants/theme";

interface ExerciseListItemProps {
  exercise: Exercise;
  onPress: () => void;
}

// A single row in an exercise list: name + primary/secondary muscle tags + a
// trailing chevron. Used by both workout/select.tsx (the exercise picker) and
// exercises/index.tsx (the browse-only Exercise Library menu) so the two
// lists can never visually drift apart.
export function ExerciseListItem({ exercise, onPress }: ExerciseListItemProps) {
  return (
    <TouchableOpacity style={styles.exerciseItem} onPress={onPress}>
      <View style={styles.exerciseInfo}>
        <Text style={styles.exerciseName}>{exercise.name}</Text>
        <View style={styles.muscleTags}>
          <Text style={styles.primaryMuscle}>{exercise.primaryMuscle}</Text>
          {exercise.secondaryMuscles.map(m => (
            <Text key={m} style={styles.secondaryMuscle}>{m}</Text>
          ))}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.border} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  exerciseItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.background,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '500',
    marginBottom: 4,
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
});
