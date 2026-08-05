# Graph Report - moja-pierwsza-apka  (2026-08-04)

## Corpus Check
- 47 files · ~174,809 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 364 nodes · 722 edges · 40 communities (14 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `2375e438`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- active.tsx
- exercise-fields.ts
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
- expo-dev-client
- expo-image
- expo-linking
- expo-router
- expo-splash-screen
- expo
- expo-system-ui
- expo-constants
- expo-web-browser
- react
- @expo/vector-icons
- history.tsx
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
- expo-haptics

## God Nodes (most connected - your core abstractions)
1. `useWorkout()` - 25 edges
2. `Colors` - 22 edges
3. `Spacing` - 21 edges
4. `getSetFields()` - 16 edges
5. `BorderRadius` - 16 edges
6. `Exercise` - 16 edges
7. `expo` - 14 edges
8. `expo-router` - 13 edges
9. `isEmptySetValue()` - 11 edges
10. `useAuth()` - 11 edges

## Surprising Connections (you probably didn't know these)
- `Index()` --calls--> `useWorkout()`  [EXTRACTED]
  app/index.tsx → hooks/use-workout.tsx
- `LoginScreen()` --calls--> `useAuth()`  [EXTRACTED]
  app/login.tsx → hooks/use-auth.tsx
- `usePlanEditor()` --indirect_call--> `normalizePlanSet()`  [INFERRED]
  hooks/use-plan-editor.ts → constants/set-values.ts
- `RootNavigator()` --calls--> `useAuth()`  [EXTRACTED]
  app/_layout.tsx → hooks/use-auth.tsx
- `HistoryEntry` --references--> `SetEntry`  [EXTRACTED]
  app/exercises/[id].tsx → constants/theme.ts

## Import Cycles
- None detected.

## Communities (40 total, 26 thin omitted)

### Community 0 - "active.tsx"
Cohesion: 0.09
Nodes (30): ActiveWorkout(), styles, ActionSheet(), ActionSheetAction, ActionSheetProps, styles, PlanExerciseEditorProps, styles (+22 more)

### Community 1 - "exercise-fields.ts"
Cohesion: 0.13
Nodes (26): ExerciseDetail(), HistoryEntry, styles, styles, WorkoutDetail(), CATEGORY_SET_FIELDS, DEFAULT_SET_FIELDS, formatSetValues() (+18 more)

### Community 2 - "expo"
Cohesion: 0.06
Nodes (30): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, package, predictiveBackGestureEnabled (+22 more)

### Community 3 - "theme.ts"
Cohesion: 0.09
Nodes (31): styles, Index(), LINK_HIT_SLOP, styles, LoginScreen(), styles, styles, Button() (+23 more)

### Community 4 - "use-workout.tsx"
Cohesion: 0.11
Nodes (32): ExerciseLibrary(), CreatePlan(), styles, PlanDetail(), styles, ExerciseSelect(), PlanExerciseEditor(), ActiveWorkoutState (+24 more)

### Community 5 - "package.json"
Cohesion: 0.10
Nodes (19): eslint, eslint-config-expo, devDependencies, eslint, eslint-config-expo, @types/react, typescript, main (+11 more)

### Community 6 - "settings.tsx"
Cohesion: 0.09
Nodes (29): RootNavigator(), formatDuration(), formatLastSynced(), SettingsScreen(), styles, DevActionId, DevMenuModal(), DevMenuModalProps (+21 more)

### Community 7 - "Project: Workout Tracker (Mobile App)"
Cohesion: 0.17
Nodes (11): 1. Project Overview, 2. Tech Stack, 3. Strict Architectural & Coding Rules, 4. App Architecture & Directory Structure, 5. Core Data Types Reference, 6. Known Patterns & Gotchas (Crucial), 7. Current Status & Known Issues (Follow-ups), 🤖 AI Assistant Guidelines (Claude.md) (+3 more)

### Community 8 - "include"
Cohesion: 0.18
Nodes (10): expo-env.d.ts, expo/tsconfig.base, .expo/types/**/*.ts, **/*.ts, **/*.tsx, compilerOptions, paths, strict (+2 more)

### Community 9 - "dependencies"
Cohesion: 0.22
Nodes (9): expo-apple-authentication, expo-status-bar, expo-symbols, dependencies, expo-apple-authentication, expo-status-bar, expo-symbols, react-dom (+1 more)

### Community 10 - "Welcome to your Expo app 👋"
Cohesion: 0.33
Nodes (5): Get a fresh project, Get started, Join the community, Learn more, Welcome to your Expo app 👋

### Community 25 - "history.tsx"
Cohesion: 0.12
Nodes (26): collectMaxLifts(), collectWeeklyVolume(), formatExactVolume(), formatVolume(), formatWeekLabel(), fromDateKey(), HistoryDashboard(), isPerformedSet() (+18 more)

### Community 39 - "use-workout-store.tsx"
Cohesion: 0.31
Nodes (8): ExerciseType, EQUIPMENT_ICON_MAP, EXERCISE_LIBRARY, mapCategory(), mapExercise(), mapIcon(), mapType(), RawExercise

## Knowledge Gaps
- **150 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+145 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `plugins` connect `expo` to `history.tsx`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `expo-router` connect `history.tsx` to `active.tsx`, `exercise-fields.ts`, `expo`, `theme.ts`, `use-workout.tsx`, `settings.tsx`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _150 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.08961593172119488 - nodes in this community are weakly interconnected._
- **Should `exercise-fields.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.1310344827586207 - nodes in this community are weakly interconnected._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.06451612903225806 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09230769230769231 - nodes in this community are weakly interconnected._