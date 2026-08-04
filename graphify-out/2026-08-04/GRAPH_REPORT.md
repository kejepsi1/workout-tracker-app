# Graph Report - moja-pierwsza-apka  (2026-08-04)

## Corpus Check
- 45 files · ~168,829 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 338 nodes · 663 edges · 39 communities (13 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `a7112a41`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- active.tsx
- mock-data.ts
- expo
- theme.ts
- use-workout.tsx
- package.json
- settings.tsx
- Project: Workout Tracker (Mobile App)
- include
- dependencies
- Welcome to your Expo app 👋
- eslint.config.js
- expo-font
- expo-haptics
- expo-image
- expo-linking
- expo-router
- expo-splash-screen
- use-workout-store.tsx
- expo-system-ui
- expo-constants
- expo-web-browser
- react
- @expo/vector-icons
- expo
- @react-native-google-signin/google-signin
- react-native-gesture-handler
- react-native-reanimated
- react-native-screens
- react-native-web
- react-native-worklets
- @react-navigation/bottom-tabs
- @react-navigation/elements
- @react-navigation/native
- react-native-safe-area-context
- react-native
- @react-native-async-storage/async-storage
- expo-apple-authentication

## God Nodes (most connected - your core abstractions)
1. `useWorkout()` - 25 edges
2. `Colors` - 20 edges
3. `Spacing` - 19 edges
4. `Exercise` - 15 edges
5. `expo` - 14 edges
6. `BorderRadius` - 14 edges
7. `expo-router` - 13 edges
8. `getSetFields()` - 13 edges
9. `useAuth()` - 11 edges
10. `ActiveWorkout()` - 10 edges

## Surprising Connections (you probably didn't know these)
- `usePlanEditor()` --indirect_call--> `normalizePlanSet()`  [INFERRED]
  hooks/use-plan-editor.ts → constants/set-values.ts
- `RootNavigator()` --calls--> `useAuth()`  [EXTRACTED]
  app/_layout.tsx → hooks/use-auth.tsx
- `HistoryEntry` --references--> `SetEntry`  [EXTRACTED]
  app/exercises/[id].tsx → constants/theme.ts
- `ExerciseDetail()` --calls--> `useWorkout()`  [EXTRACTED]
  app/exercises/[id].tsx → hooks/use-workout.tsx
- `ExerciseLibrary()` --calls--> `useWorkout()`  [EXTRACTED]
  app/exercises/index.tsx → hooks/use-workout.tsx

## Import Cycles
- None detected.

## Communities (39 total, 26 thin omitted)

### Community 0 - "active.tsx"
Cohesion: 0.10
Nodes (32): ExerciseDetail(), HistoryEntry, styles, collectMaxLifts(), HistoryDashboard(), ActiveWorkout(), styles, WorkoutDetail() (+24 more)

### Community 1 - "mock-data.ts"
Cohesion: 0.15
Nodes (18): SetField, SetValues, SessionExercise, createId(), EXERCISES_PER_SESSION, generateMockSessions(), generateSessionExercise(), pickExercises() (+10 more)

### Community 2 - "expo"
Cohesion: 0.06
Nodes (30): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, package, predictiveBackGestureEnabled (+22 more)

### Community 3 - "theme.ts"
Cohesion: 0.09
Nodes (47): ExerciseLibrary(), styles, MaxLift, styles, Index(), LINK_HIT_SLOP, styles, styles (+39 more)

### Community 4 - "use-workout.tsx"
Cohesion: 0.17
Nodes (21): ActiveWorkoutState, CloudBackup, TrainingPlan, WorkoutSession, createId(), LegacyTrainingPlan, migratePlans(), STORAGE_KEYS (+13 more)

### Community 5 - "package.json"
Cohesion: 0.10
Nodes (19): eslint, eslint-config-expo, devDependencies, eslint, eslint-config-expo, @types/react, typescript, main (+11 more)

### Community 6 - "settings.tsx"
Cohesion: 0.08
Nodes (32): RootNavigator(), LoginScreen(), formatDuration(), formatLastSynced(), SettingsScreen(), styles, DevActionId, DevMenuModal() (+24 more)

### Community 7 - "Project: Workout Tracker (Mobile App)"
Cohesion: 0.17
Nodes (11): 1. Project Overview, 2. Tech Stack, 3. Strict Architectural & Coding Rules, 4. App Architecture & Directory Structure, 5. Core Data Types Reference, 6. Known Patterns & Gotchas (Crucial), 7. Current Status & Known Issues (Follow-ups), 🤖 AI Assistant Guidelines (Claude.md) (+3 more)

### Community 8 - "include"
Cohesion: 0.18
Nodes (10): expo-env.d.ts, expo/tsconfig.base, .expo/types/**/*.ts, **/*.ts, **/*.tsx, compilerOptions, paths, strict (+2 more)

### Community 9 - "dependencies"
Cohesion: 0.22
Nodes (9): expo-dev-client, expo-status-bar, expo-symbols, dependencies, expo-dev-client, expo-status-bar, expo-symbols, react-dom (+1 more)

### Community 10 - "Welcome to your Expo app 👋"
Cohesion: 0.33
Nodes (5): Get a fresh project, Get started, Join the community, Learn more, Welcome to your Expo app 👋

### Community 19 - "use-workout-store.tsx"
Cohesion: 0.31
Nodes (8): ExerciseType, EQUIPMENT_ICON_MAP, EXERCISE_LIBRARY, mapCategory(), mapExercise(), mapIcon(), mapType(), RawExercise

## Knowledge Gaps
- **142 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+137 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `plugins` connect `expo` to `theme.ts`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Why does `expo-router` connect `theme.ts` to `active.tsx`, `expo`, `settings.tsx`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _142 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10256410256410256 - nodes in this community are weakly interconnected._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08619777895293496 - nodes in this community are weakly interconnected._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._