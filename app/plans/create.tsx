import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView } from "react-native";
import { useState } from "react";
import { useRouter } from "expo-router";
import { Colors, Spacing, BorderRadius } from "../../constants/theme";
import { useWorkout } from "../../hooks/use-workout";
import { Ionicons } from "@expo/vector-icons";

export default function CreatePlan() {
  const router = useRouter();
  const { pendingExercises, addPlan, removePendingExercise, clearPending } = useWorkout();
  const [name, setName] = useState("");

  const handleSave = () => {
    if (!name.trim()) return;
    if (pendingExercises.length === 0) return;

    addPlan({
      id: Math.random().toString(36).substr(2, 9),
      name,
      exerciseIds: pendingExercises.map(e => e.id),
    });
    router.back();
  };

  return (
    <View style={styles.container}>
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

        <View style={styles.exerciseSection}>
          <View style={styles.sectionHeader}>
            <Text style={styles.label}>Exercises ({pendingExercises.length})</Text>
            <TouchableOpacity 
              style={styles.addButton}
              onPress={() => router.push('/workout/select')}
            >
              <Ionicons name="add" size={20} color={Colors.primary} />
              <Text style={styles.addButtonText}>Add</Text>
            </TouchableOpacity>
          </View>

          {pendingExercises.map((exercise, index) => (
            <View key={`${exercise.id}-${index}`} style={styles.exerciseCard}>
              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseMuscle}>{exercise.primaryMuscle}</Text>
              </View>
              <TouchableOpacity 
                onPress={() => removePendingExercise(exercise.id)}
                style={styles.removeButton}
              >
                <Ionicons name="close-circle" size={24} color={Colors.error} />
              </TouchableOpacity>
            </View>
          ))}

          {pendingExercises.length === 0 && (
            <TouchableOpacity 
              style={styles.emptyState}
              onPress={() => router.push('/workout/select')}
            >
              <Ionicons name="barbell-outline" size={48} color={Colors.textSecondary} />
              <Text style={styles.emptyStateText}>No exercises added yet.</Text>
              <Text style={styles.emptyStateSubtext}>Tap to browse the library.</Text>
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity 
          style={[
            styles.saveButton,
            (!name.trim() || pendingExercises.length === 0) && styles.saveButtonDisabled
          ]}
          onPress={handleSave}
          disabled={!name.trim() || pendingExercises.length === 0}
        >
          <Text style={styles.saveButtonText}>Save Plan</Text>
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
  exerciseSection: {
    flex: 1,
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
  exerciseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  exerciseMuscle: {
    color: Colors.primary,
    fontSize: 12,
    marginTop: 2,
  },
  removeButton: {
    padding: 4,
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
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderColor: Colors.border,
  },
  saveButton: {
    backgroundColor: Colors.primary,
    padding: Spacing.md,
    borderRadius: BorderRadius.lg,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    color: Colors.background,
    fontSize: 18,
    fontWeight: 'bold',
  },
});
