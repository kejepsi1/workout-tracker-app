import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Colors, Exercise, PlanExercise, PlanSet, Spacing } from "../constants/theme";
import { SetValueInput } from "./SetValueInput";

interface PlanExerciseEditorProps {
  planExercise: PlanExercise;
  exercise?: Exercise;
  onAddSet: () => void;
  onRemoveSet: (setIndex: number) => void;
  onUpdateSet: (setIndex: number, field: keyof Omit<PlanSet, 'id'>, value: number) => void;
  onRemoveExercise: () => void;
}

// One exercise block inside a Training Plan editor: title, target-set rows and
// an "Add Set" affordance. Deliberately mirrors the active-workout tracker's
// layout so a plan reads like the session it will produce - minus the
// completion checkbox and timer, which only make sense while training.
export function PlanExerciseEditor({
  planExercise,
  exercise,
  onAddSet,
  onRemoveSet,
  onUpdateSet,
  onRemoveExercise,
}: PlanExerciseEditorProps) {
  const isCardio = exercise?.type === 'cardio';

  return (
    <View style={styles.exerciseContainer}>
      <View style={styles.exerciseHeader}>
        <Text style={styles.exerciseTitle}>{exercise?.name || 'Exercise'}</Text>
        <TouchableOpacity onPress={onRemoveExercise}>
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <View style={styles.setLabels}>
        <Text style={[styles.label, { width: 40 }]}>Set</Text>
        <Text style={[styles.label, { flex: 1 }]}>
          {isCardio ? 'Time (sec)' : 'Weight (kg)'}
        </Text>
        <Text style={[styles.label, { flex: 1 }]}>Reps</Text>
        <View style={{ width: 40 }} />
      </View>

      {planExercise.sets.map((set, setIdx) => {
        const mainVal = isCardio ? set.duration : set.weight;

        return (
          <View key={set.id} style={styles.setRow}>
            <Text style={styles.setText}>{setIdx + 1}</Text>

            {/* Target Value Input (Weight / Duration) */}
            <SetValueInput
              value={mainVal}
              allowDecimal={!isCardio}
              onChangeValue={(val) => onUpdateSet(setIdx, isCardio ? 'duration' : 'weight', val)}
            />

            {/* Target Reps Input */}
            <SetValueInput
              value={set.reps}
              onChangeValue={(val) => onUpdateSet(setIdx, 'reps', val)}
            />

            <TouchableOpacity onPress={() => onRemoveSet(setIdx)} style={styles.removeSetButton}>
              <Ionicons name="close-circle" size={22} color={Colors.border} />
            </TouchableOpacity>
          </View>
        );
      })}

      <TouchableOpacity style={styles.addSetButton} onPress={onAddSet}>
        <Text style={styles.addSetText}>+ Add Set</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  exerciseContainer: {
    marginBottom: Spacing.xl,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  exerciseTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
    flex: 1,
    marginRight: Spacing.sm,
  },
  setLabels: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
    paddingHorizontal: Spacing.sm,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.sm,
    gap: Spacing.sm,
  },
  setText: {
    width: 40,
    color: Colors.text,
    textAlign: 'center',
    fontWeight: '600',
  },
  removeSetButton: {
    width: 40,
    alignItems: 'center',
  },
  addSetButton: {
    paddingVertical: 8,
    alignItems: 'center',
    marginTop: 4,
  },
  addSetText: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
});
