import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { PlanExerciseEditor } from "../../components/PlanExerciseEditor";
import { BorderRadius, Colors, Spacing, TrainingPlan } from "../../constants/theme";
import { usePlanEditor } from "../../hooks/use-plan-editor";
import { useWorkout } from "../../hooks/use-workout";

export default function PlanDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { plans, exercises, updatePlan, deletePlan, startPlan, activeWorkout, setActiveWorkout } = useWorkout();

  const plan = plans.find(p => p.id === id);
  const {
    name,
    setName,
    planExercises,
    addSet,
    removeSet,
    updateSet,
    removeExercise,
    canSave,
    buildPlan,
  } = usePlanEditor(plan);

  const handleSave = () => {
    if (!plan || !canSave) return;
    updatePlan(buildPlan(plan.id));
    router.back();
  };

  const handleDelete = () => {
    if (!plan) return;
    Alert.alert(
      "Delete Plan",
      `Are you sure you want to delete "${plan.name}"? This action cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            deletePlan(plan.id);
            router.back();
          }
        }
      ]
    );
  };

  const handleStart = () => {
    if (!plan) return;

    // Persist any in-progress edits first, so the session that gets built
    // reflects what the user is actually looking at on screen.
    const latestPlan: TrainingPlan = canSave ? buildPlan(plan.id) : plan;
    if (canSave) updatePlan(latestPlan);

    const launch = () => {
      startPlan(latestPlan);
      router.push('/workout/active');
    };

    // active.tsx only seeds a workout from the plan when there isn't one
    // already running - warn instead of silently ignoring the plan's targets.
    if (activeWorkout) {
      Alert.alert(
        "Workout in Progress",
        "You already have an active workout. Discard it and start this plan instead?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Resume Current", onPress: () => router.push('/workout/active') },
          {
            text: "Discard & Start",
            style: "destructive",
            onPress: () => {
              setActiveWorkout(null);
              launch();
            }
          }
        ]
      );
      return;
    }

    launch();
  };

  if (!plan) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Plan' }} />
        <Text style={styles.errorText}>Plan not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: plan.name,
          headerRight: () => (
            <TouchableOpacity onPress={handleSave} disabled={!canSave}>
              <Text style={[styles.headerAction, !canSave && styles.headerActionDisabled]}>Save</Text>
            </TouchableOpacity>
          ),
        }}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.inputSection}>
          <Text style={styles.label}>Plan Name</Text>
          <TextInput
            style={styles.nameInput}
            placeholder="e.g. Upper Body, Leg Day"
            placeholderTextColor={Colors.textSecondary}
            value={name}
            onChangeText={setName}
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.label}>Exercises ({planExercises.length})</Text>
          <TouchableOpacity
            style={styles.addButton}
            onPress={() => router.push('/workout/select')}
          >
            <Ionicons name="add" size={20} color={Colors.primary} />
            <Text style={styles.addButtonText}>Add</Text>
          </TouchableOpacity>
        </View>

        {planExercises.map((planEx, exIdx) => (
          <PlanExerciseEditor
            key={planEx.id}
            planExercise={planEx}
            exercise={exercises.find(e => e.id === planEx.exerciseId)}
            onAddSet={() => addSet(exIdx)}
            onRemoveSet={(setIdx) => removeSet(exIdx, setIdx)}
            onUpdateSet={(setIdx, field, value) => updateSet(exIdx, setIdx, field, value)}
            onRemoveExercise={() => removeExercise(exIdx)}
          />
        ))}

        {planExercises.length === 0 && (
          <TouchableOpacity
            style={styles.emptyState}
            onPress={() => router.push('/workout/select')}
          >
            <Ionicons name="barbell-outline" size={48} color={Colors.textSecondary} />
            <Text style={styles.emptyStateText}>No exercises in this plan.</Text>
            <Text style={styles.emptyStateSubtext}>Tap to browse the library.</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color={Colors.error} />
          <Text style={styles.deleteButtonText}>Delete Plan</Text>
        </TouchableOpacity>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.startButton} onPress={handleStart}>
          <Text style={styles.startButtonText}>Start Workout</Text>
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
    paddingBottom: Spacing.xl,
  },
  errorText: {
    color: Colors.error,
    fontSize: 18,
    textAlign: 'center',
    marginTop: 100,
  },
  headerAction: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  headerActionDisabled: {
    opacity: 0.4,
  },
  inputSection: {
    marginBottom: Spacing.xl,
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginBottom: Spacing.sm,
  },
  nameInput: {
    backgroundColor: Colors.card,
    color: Colors.text,
    fontSize: 20,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addButtonText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyStateText: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
    marginTop: Spacing.md,
  },
  emptyStateSubtext: {
    color: Colors.textSecondary,
    fontSize: 14,
    marginTop: 4,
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
    marginTop: Spacing.lg,
  },
  deleteButtonText: {
    color: Colors.error,
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  startButton: {
    backgroundColor: Colors.primary,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  startButtonText: {
    color: Colors.background,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
