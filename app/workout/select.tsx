import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ExerciseListItem } from "../../components/ExerciseListItem";
import { BorderRadius, Colors, Exercise, Spacing } from "../../constants/theme";
import { useWorkout } from "../../hooks/use-workout";

export default function ExerciseSelect() {
  const router = useRouter();
  const { exercises, addPendingExercise } = useWorkout();
  const [search, setSearch] = useState("");
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null);

  const muscles = useMemo(() => {
    const all = exercises.map(e => e.primaryMuscle);
    return ["All", ...Array.from(new Set(all))];
  }, [exercises]);

  const filteredExercises = useMemo(() => {
    return exercises.filter(e => {
      const matchesSearch = e.name.toLowerCase().includes(search.toLowerCase());
      const matchesMuscle = !selectedMuscle || selectedMuscle === "All" || e.primaryMuscle === selectedMuscle;
      return matchesSearch && matchesMuscle;
    });
  }, [exercises, search, selectedMuscle]);

  const handleSelect = (exercise: Exercise) => {
    addPendingExercise(exercise);
    router.back();
  };

  return (
    <View style={styles.container}>
      {/* Explicit dismissal so leaving never depends on the swipe-down gesture
          alone - that gesture can be blocked by an open keyboard or a
          scrolling list, which would otherwise strand the user in the modal.
          Merges with the title registered in _layout.tsx. */}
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

      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color={Colors.textSecondary} style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search exercises..."
          placeholderTextColor={Colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.filterContainer}>
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={muscles}
          keyExtractor={item => item}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterBadge,
                selectedMuscle === item && styles.filterBadgeActive
              ]}
              onPress={() => setSelectedMuscle(item)}
            >
              <Text style={[
                styles.filterText,
                selectedMuscle === item && styles.filterTextActive
              ]}>{item}</Text>
            </TouchableOpacity>
          )}
          contentContainerStyle={styles.filterList}
        />
      </View>

      <FlatList
        data={filteredExercises}
        keyExtractor={item => item.id}
        renderItem={({ item }) => (
          <ExerciseListItem exercise={item} onPress={() => handleSelect(item)} />
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />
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
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    margin: Spacing.md,
    paddingHorizontal: Spacing.md,
    borderRadius: BorderRadius.md,
    height: 44,
  },
  searchIcon: {
    marginRight: Spacing.sm,
  },
  searchInput: {
    flex: 1,
    color: Colors.text,
    fontSize: 16,
  },
  filterContainer: {
    marginBottom: Spacing.sm,
  },
  filterList: {
    paddingHorizontal: Spacing.md,
  },
  filterBadge: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: Colors.card,
    marginRight: Spacing.sm,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterBadgeActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterText: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '500',
  },
  filterTextActive: {
    color: Colors.background,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: Spacing.md,
  },
});
