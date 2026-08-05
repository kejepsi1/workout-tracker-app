import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import {
  getSetFieldLabels,
  getSetFields,
  SET_FIELD_ALLOWS_DECIMAL,
  toDisplaySetValue,
  toStorageSetValue,
} from "../constants/exercise-fields";
import { Colors, Exercise, PlanExercise, PlanSet, Spacing } from "../constants/theme";
import { useSettings } from "../hooks/use-settings";
import { ExerciseNameLink } from "./ExerciseNameLink";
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
  // Same category-driven columns the active workout uses. They have to agree:
  // buildSetsFromPlan() only carries across the fields the category tracks, so
  // a target typed into a column the workout doesn't render would be dropped.
  const fields = getSetFields(exercise?.category);

  // Read here rather than taken as a prop: both plan screens render this, and
  // neither of them otherwise cares what unit is on screen. Conversion happens
  // at this boundary, so onUpdateSet - and usePlanEditor behind it - keeps
  // receiving and storing kg, and normalizePlanSet still sees canonical values.
  const { settings } = useSettings();
  const weightUnit = settings.weightUnit;
  const setFieldLabels = getSetFieldLabels(weightUnit);

  return (
    <View style={styles.exerciseContainer}>
      <View style={styles.exerciseHeader}>
        <ExerciseNameLink exercise={exercise} style={styles.exerciseTitle} iconSize={18} />
        <TouchableOpacity onPress={onRemoveExercise}>
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <View style={styles.setLabels}>
        <Text style={[styles.label, { width: 40 }]}>Set</Text>
        {fields.map(field => (
          <Text key={field} style={[styles.label, { flex: 1 }]}>
            {setFieldLabels[field]}
          </Text>
        ))}
        {fields.length === 1 && <View style={{ flex: 1 }} />}
        <View style={{ width: 40 }} />
      </View>

      {planExercise.sets.map((set, setIdx) => {
        return (
          <View key={set.id} style={styles.setRow}>
            <Text style={styles.setText}>{setIdx + 1}</Text>

            {fields.map(field => (
              <SetValueInput
                key={field}
                value={toDisplaySetValue(field, set[field], weightUnit)}
                allowDecimal={SET_FIELD_ALLOWS_DECIMAL[field]}
                onChangeValue={(val) =>
                  onUpdateSet(setIdx, field, toStorageSetValue(field, val, weightUnit))
                }
              />
            ))}
            {fields.length === 1 && <View style={{ flex: 1 }} />}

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
  // Typography only - ExerciseNameLink owns the row layout now.
  exerciseTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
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
