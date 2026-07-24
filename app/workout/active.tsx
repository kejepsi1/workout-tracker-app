import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { BorderRadius, Colors, SessionExercise, SetEntry, Spacing } from "../../constants/theme";
import { useWorkout } from "../../hooks/use-workout";

export default function ActiveWorkout() {
  const router = useRouter();
  const { pendingExercises, saveSession, addPendingExercise } = useWorkout();
  
  const [seconds, setSeconds] = useState(0);
  const [sessionExercises, setSessionExercises] = useState<SessionExercise[]>([]);
  
// Track how many exercises have been synced to avoid duplicates
  const processedCount = useRef(0);

  // Sync new pending exercises added during workout or from initial load
  useEffect(() => {
    if (pendingExercises.length > processedCount.current) {
      // Find only the newly added exercises
      const newExercises = pendingExercises.slice(processedCount.current);
      
      const newSessionExercises = newExercises.map(e => ({
        id: Math.random().toString(36).substring(2, 9),
        exerciseId: e.id,
        sets: [{ id: '1', weight: 0, reps: 0, isCompleted: false }]
      }));

      setSessionExercises(prev => [...prev, ...newSessionExercises]);
      
      // Update the ref to track how many we have processed
      processedCount.current = pendingExercises.length;
    }
  }, [pendingExercises]);

  // Timer
  useEffect(() => {
    const interval = setInterval(() => setSeconds(s => s + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const formatTime = (totalSeconds: number) => {
    const hrs = Math.floor(totalSeconds / 3600);
    const mins = Math.floor((totalSeconds % 3600) / 60);
    const secs = totalSeconds % 60;
    return `${hrs > 0 ? hrs + ':' : ''}${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const addSet = (exerciseIndex: number) => {
    const lastSet = sessionExercises[exerciseIndex].sets[sessionExercises[exerciseIndex].sets.length - 1];
    const newSet: SetEntry = {
      id: Math.random().toString(36).substr(2, 9),
      weight: lastSet?.weight || 0,
      reps: lastSet?.reps || 0,
      duration: lastSet?.duration || 0,
      isCompleted: false
    };
    
    const updated = [...sessionExercises];
    updated[exerciseIndex].sets.push(newSet);
    setSessionExercises(updated);
  };

  const updateSet = (exerciseIndex: number, setIndex: number, field: keyof SetEntry, value: any) => {
    const updated = [...sessionExercises];
    updated[exerciseIndex].sets[setIndex] = {
      ...updated[exerciseIndex].sets[setIndex],
      [field]: value
    };
    setSessionExercises(updated);
  };

  const handleFinish = () => {
    Alert.alert("Finish Workout", "Are you sure you want to end this session?", [
      { text: "Cancel", style: "cancel" },
      { 
        text: "Finish", 
        style: "default",
        onPress: () => {
          saveSession({
            id: Math.random().toString(36).substr(2, 9),
            date: new Date().toISOString(),
            duration: seconds,
            exercises: sessionExercises,
          });
          router.replace('/');
        }
      }
    ]);
  };

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.timer}>{formatTime(seconds)}</Text>
          <Text style={styles.status}>Workout in progress</Text>
        </View>
        <TouchableOpacity style={styles.finishButton} onPress={handleFinish}>
          <Text style={styles.finishButtonText}>Finish</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {sessionExercises.map((sessionEx, exIdx) => {
          const exerciseInfo = pendingExercises.find(e => e.id === sessionEx.exerciseId);
          return (
            <View key={sessionEx.id} style={styles.exerciseContainer}>
              <Text style={styles.exerciseTitle}>{exerciseInfo?.name || 'Exercise'}</Text>
              
              <View style={styles.setLabels}>
                <Text style={[styles.label, { width: 40 }]}>Set</Text>
                <Text style={[styles.label, { flex: 1 }]}>
                  {exerciseInfo?.type === 'cardio' ? 'Time (sec)' : 'Weight (kg)'}
                </Text>
                <Text style={[styles.label, { flex: 1 }]}>
                  {exerciseInfo?.type === 'cardio' ? 'Reps' : 'Reps'}
                </Text>
                <View style={{ width: 40 }} />
              </View>

              {sessionEx.sets.map((set, setIdx) => (
                <View key={set.id} style={styles.setRow}>
                  <Text style={styles.setText}>{setIdx + 1}</Text>
                  
                  {/* Weight / Duration Input */}
                  <TextInput
                    style={styles.setInput}
                    keyboardType="numeric"
                    placeholder="-"
                    placeholderTextColor={Colors.textSecondary}
                    value={
                      exerciseInfo?.type === 'cardio'
                        ? (set.duration ? set.duration.toString() : '')
                        : (set.weight ? set.weight.toString() : '')
                    }
                    onChangeText={(val) => {
                      const numVal = parseFloat(val);
                      updateSet(
                        exIdx, 
                        setIdx, 
                        exerciseInfo?.type === 'cardio' ? 'duration' : 'weight', 
                        isNaN(numVal) ? 0 : numVal
                      );
                    }}
                  />
                  
                  {/* Reps Input */}
                  <TextInput
                    style={styles.setInput}
                    keyboardType="numeric"
                    placeholder="-"
                    placeholderTextColor={Colors.textSecondary}
                    value={set.reps ? set.reps.toString() : ''}
                    onChangeText={(val) => {
                      const numVal = parseInt(val);
                      updateSet(exIdx, setIdx, 'reps', isNaN(numVal) ? 0 : numVal);
                    }}
                  />
                  
                  <TouchableOpacity 
                    onPress={() => updateSet(exIdx, setIdx, 'isCompleted', !set.isCompleted)}
                    style={[styles.checkButton, set.isCompleted && styles.checkButtonActive]}
                  >
                    <Ionicons 
                      name={set.isCompleted ? "checkmark-circle" : "ellipse-outline"} 
                      size={24} 
                      color={set.isCompleted ? Colors.primary : Colors.border} 
                    />
                  </TouchableOpacity>
                </View>
              ))}

              <TouchableOpacity style={styles.addSetButton} onPress={() => addSet(exIdx)}>
                <Text style={styles.addSetText}>+ Add Set</Text>
              </TouchableOpacity>
            </View>
          );
        })}

        <TouchableOpacity 
          style={styles.addExerciseButton}
          onPress={() => router.push('/workout/select')}
        >
          <Text style={styles.addExerciseText}>Add Exercise</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    backgroundColor: Colors.card,
  },
  timer: {
    fontSize: 32,
    fontWeight: 'bold',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  status: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  finishButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: 20,
  },
  finishButtonText: {
    color: Colors.background,
    fontWeight: 'bold',
  },
  scrollContent: {
    padding: Spacing.md,
    paddingBottom: 100,
  },
  exerciseContainer: {
    marginBottom: Spacing.xl,
  },
  exerciseTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
    marginBottom: Spacing.md,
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
  setInput: {
    flex: 1,
    backgroundColor: Colors.card,
    color: Colors.text,
    textAlign: 'center',
    padding: 8,
    borderRadius: 8,
    fontSize: 16,
  },
  checkButton: {
    width: 40,
    alignItems: 'center',
  },
  checkButtonActive: {
    // optional styling for active state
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
  addExerciseButton: {
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    alignItems: 'center',
    marginTop: Spacing.md,
  },
  addExerciseText: {
    color: Colors.primary,
    fontSize: 16,
    fontWeight: 'bold',
  },
});
