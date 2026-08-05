import { Ionicons } from "@expo/vector-icons";
import { Link, Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Button } from "../components/Button";
import { BorderRadius, Colors, Spacing } from "../constants/theme";
import { useWorkout } from "../hooks/use-workout";

// Inline text links are only ~20pt tall. They stay visually as links (a boxed
// <Button> would restyle the whole dashboard), but get padded out to the 44pt
// iOS touch minimum.
const LINK_HIT_SLOP = { top: 12, bottom: 12, left: 12, right: 12 };

export default function Index() {
  const router = useRouter();
  const { plans, sessions, clearPending, clearPendingSwap, activeWorkout } = useWorkout();

  // Both scratch buffers are dropped on the way back to Home, so an abandoned
  // pick can't leak into the next workout. Cleared side by side rather than
  // folding one into the other: active.tsx calls clearPending() from its own
  // effect, and a swap must not be collected by that.
  useFocusEffect(
    useCallback(() => {
      clearPending();
      clearPendingSwap();
    }, [clearPending, clearPendingSwap])
  );

  const startCustomWorkout = () => {
    clearPending();
    router.push('/workout/active');
  };

  // sessions is already newest-first (saveSession prepends), so no re-sort needed here
  const recentSessions = sessions.slice(0, 5);

  return (
    <>
      {/* Merges into the "Fitness" title registered in _layout.tsx. */}
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/settings')}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Settings"
              style={({ pressed }) => [styles.headerButton, pressed && styles.headerButtonPressed]}
            >
              <Ionicons name="settings-outline" size={24} color={Colors.primary} />
            </Pressable>
          ),
        }}
      />

      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.title}>Summary</Text>
        <TouchableOpacity onPress={() => router.push('/exercises')} hitSlop={LINK_HIT_SLOP}>
          <Text style={styles.linkText}>Exercise Library</Text>
        </TouchableOpacity>
      </View>

      {activeWorkout ? (
        <Button
          title="Resume Active Workout"
          onPress={() => router.push('/workout/active')}
          style={styles.mainAction}
        />
      ) : (
        <Button
          title="Start Empty Workout"
          onPress={startCustomWorkout}
          style={styles.mainAction}
        />
      )}

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Training Plans</Text>
          <Link href="/plans/create" asChild>
            <TouchableOpacity onPress={() => clearPending()} hitSlop={LINK_HIT_SLOP}>
              <Text style={styles.linkText}>New Plan</Text>
            </TouchableOpacity>
          </Link>
        </View>
        
        {plans.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>Create a plan to save time during your session.</Text>
          </View>
        ) : (
          plans.map(plan => (
            // Opens the plan detail screen (view/edit/delete) - starting the
            // workout is an explicit action from there, not a side effect of
            // tapping the card.
            <TouchableOpacity
              key={plan.id}
              style={styles.planCard}
              onPress={() => router.push({ pathname: '/plans/[id]', params: { id: plan.id } })}
            >
              <View style={styles.planRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.planName}>{plan.name}</Text>
                  <Text style={styles.planDetails}>{plan.exercises.length} Exercises</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={Colors.border} />
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>History</Text>
          <TouchableOpacity onPress={() => router.push('/history')} hitSlop={LINK_HIT_SLOP}>
            <Text style={styles.linkText}>View All Analytics</Text>
          </TouchableOpacity>
        </View>
        {sessions.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>No recent workouts yet.</Text>
          </View>
        ) : (
          recentSessions.map(session => {
            const plan = plans.find(p => p.id === session.planId);
            return (
              <TouchableOpacity 
                key={session.id} 
                style={styles.historyCard}
                onPress={() => router.push(`/workout/${session.id}`)}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <View>
                    <Text style={styles.historyDate}>{new Date(session.date).toLocaleDateString()}</Text>
                    <Text style={styles.historyName}>
                      {plan ? plan.name : 'Custom Session'}
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={20} color={Colors.border} />
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
      </ScrollView>
    </>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.lg,
  },
  // 44pt tap target before hitSlop widens it further.
  headerButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerButtonPressed: {
    opacity: 0.6,
  },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    color: Colors.text,
  },
  // Layout only - <Button> owns the fill, padding, radius and press feedback.
  mainAction: {
    marginBottom: Spacing.xl,
  },
  section: {
    marginBottom: Spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: Colors.text,
  },
  linkText: {
    color: Colors.primary,
    fontSize: 16,
  },
  emptyCard: {
    backgroundColor: Colors.card,
    padding: Spacing.lg,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  planCard: {
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  planRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  planName: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '600',
  },
  planDetails: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  historyCard: {
    backgroundColor: Colors.card,
    padding: Spacing.md,
    borderRadius: BorderRadius.md,
    marginBottom: Spacing.sm,
  },
  historyDate: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginBottom: 2,
  },
  historyName: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '500',
  },
});
