import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Button } from "../../components/Button";
import { PlanExerciseEditor } from "../../components/PlanExerciseEditor";
import { BorderRadius, Colors, Spacing } from "../../constants/theme";
import { usePlanEditor } from "../../hooks/use-plan-editor";
import { useWorkout } from "../../hooks/use-workout";

export default function CreatePlan() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { addPlan, exercises } = useWorkout();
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
    createId,
  } = usePlanEditor();

  const handleSave = () => {
    if (!canSave) return;
    addPlan(buildPlan(createId()));
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* The name field autoFocuses, so the keyboard is up the moment this
          modal opens and the swipe-down gesture is unreliable. An explicit
          Cancel is the only guaranteed way out. */}
      <Stack.Screen
        options={{
          headerLeft: () => (
            <TouchableOpacity
              onPress={() => router.back()}
              accessibilityRole="button"
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Text style={styles.headerButton}>Cancel</Text>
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
            autoFocus
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.label}>Exercises ({planExercises.length})</Text>
          <TouchableOpacity
            style={styles.addButton}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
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
            <Text style={styles.emptyStateText}>No exercises added yet.</Text>
            <Text style={styles.emptyStateSubtext}>Tap to browse the library.</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Bottom-anchored: pad by the real home-indicator inset rather than a
          guessed constant, with a minimum so it still clears the edge on
          devices that report no inset at all. */}
      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
        <Button title="Save Plan" onPress={handleSave} disabled={!canSave} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerButton: {
    color: Colors.primary,
    fontSize: 17,
  },
  content: {
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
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
  footer: {
    padding: Spacing.md,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
});
