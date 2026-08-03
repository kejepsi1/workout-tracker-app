# Graph Report - moja-pierwsza-apka  (2026-08-04)

## Corpus Check
- 42 files · ~164,078 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 307 nodes · 572 edges · 39 communities (13 shown, 26 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `e9988178`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- active.tsx
- useWorkout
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
- expo-dev-client
- expo-system-ui
- expo-constants
- expo-web-browser
- react
- @expo/vector-icons
- expo-apple-authentication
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
- use-workout-store.tsx

## God Nodes (most connected - your core abstractions)
1. `useWorkout()` - 23 edges
2. `Colors` - 19 edges
3. `Spacing` - 18 edges
4. `expo` - 14 edges
5. `expo-router` - 13 edges
6. `BorderRadius` - 13 edges
7. `Exercise` - 12 edges
8. `getSetFields()` - 10 edges
9. `useAuth()` - 9 edges
10. `usePlanEditor()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `Index()` --calls--> `useWorkout()`  [EXTRACTED]
  app/index.tsx → hooks/use-workout.tsx
- `usePlanEditor()` --indirect_call--> `normalizePlanSet()`  [INFERRED]
  hooks/use-plan-editor.ts → constants/set-values.ts
- `RootNavigator()` --calls--> `useAuth()`  [EXTRACTED]
  app/_layout.tsx → hooks/use-auth.tsx
- `HistoryEntry` --references--> `SetEntry`  [EXTRACTED]
  app/exercises/[id].tsx → constants/theme.ts
- `ExerciseDetail()` --calls--> `useWorkout()`  [EXTRACTED]
  app/exercises/[id].tsx → hooks/use-workout.tsx

## Import Cycles
- None detected.

## Communities (39 total, 26 thin omitted)

### Community 0 - "active.tsx"
Cohesion: 0.10
Nodes (35): ExerciseDetail(), HistoryEntry, styles, ActiveWorkout(), styles, styles, WorkoutDetail(), PlanExerciseEditorProps (+27 more)

### Community 1 - "useWorkout"
Cohesion: 0.29
Nodes (11): ExerciseLibrary(), CreatePlan(), styles, PlanDetail(), styles, ExerciseSelect(), PlanExerciseEditor(), createId() (+3 more)

### Community 2 - "expo"
Cohesion: 0.07
Nodes (28): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, package, predictiveBackGestureEnabled (+20 more)

### Community 3 - "theme.ts"
Cohesion: 0.09
Nodes (35): styles, plugins, findMaxWeightForExercise(), HistoryDashboard(), styles, Index(), LINK_HIT_SLOP, styles (+27 more)

### Community 4 - "use-workout.tsx"
Cohesion: 0.19
Nodes (18): ActiveWorkoutState, TrainingPlan, WorkoutSession, createId(), LegacyTrainingPlan, migratePlans(), STORAGE_KEYS, SyncState (+10 more)

### Community 5 - "package.json"
Cohesion: 0.10
Nodes (19): eslint, eslint-config-expo, devDependencies, eslint, eslint-config-expo, @types/react, typescript, main (+11 more)

### Community 6 - "settings.tsx"
Cohesion: 0.10
Nodes (26): RootNavigator(), LoginScreen(), styles, formatDuration(), formatLastSynced(), SettingsScreen(), styles, AuthProviderId (+18 more)

### Community 7 - "Project: Workout Tracker (Mobile App)"
Cohesion: 0.17
Nodes (11): 1. Project Overview, 2. Tech Stack, 3. Strict Architectural & Coding Rules, 4. App Architecture & Directory Structure, 5. Core Data Types Reference, 6. Known Patterns & Gotchas (Crucial), 7. Current Status & Known Issues (Follow-ups), 🤖 AI Assistant Guidelines (Claude.md) (+3 more)

### Community 8 - "include"
Cohesion: 0.18
Nodes (10): expo-env.d.ts, expo/tsconfig.base, .expo/types/**/*.ts, **/*.ts, **/*.tsx, compilerOptions, paths, strict (+2 more)

### Community 9 - "dependencies"
Cohesion: 0.22
Nodes (9): expo, expo-status-bar, expo-symbols, dependencies, expo, expo-status-bar, expo-symbols, react-dom (+1 more)

### Community 10 - "Welcome to your Expo app 👋"
Cohesion: 0.33
Nodes (5): Get a fresh project, Get started, Join the community, Learn more, Welcome to your Expo app 👋

### Community 38 - "use-workout-store.tsx"
Cohesion: 0.31
Nodes (8): ExerciseType, EQUIPMENT_ICON_MAP, EXERCISE_LIBRARY, mapCategory(), mapExercise(), mapIcon(), mapType(), RawExercise

## Knowledge Gaps
- **131 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+126 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `expo` connect `expo` to `theme.ts`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Why does `plugins` connect `theme.ts` to `expo`, `settings.tsx`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Why does `expo-router` connect `theme.ts` to `active.tsx`, `useWorkout`, `settings.tsx`?**
  _High betweenness centrality (0.095) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _131 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09619450317124736 - nodes in this community are weakly interconnected._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.08773784355179703 - nodes in this community are weakly interconnected._