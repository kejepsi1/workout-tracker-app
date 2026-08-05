# Graph Report - moja-pierwsza-apka  (2026-08-05)

## Corpus Check
- 48 files · ~108,958 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 380 nodes · 794 edges · 39 communities (13 shown, 26 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 4 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3ad658b5`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- expo-font
- mock-data.ts
- expo
- active.tsx
- theme.ts
- package.json
- settings.tsx
- Project: Workout Tracker (Mobile App)
- include
- dependencies
- Welcome to your Expo app 👋
- eslint.config.js
- useWorkout
- expo-dev-client
- expo-image
- expo-linking
- expo-router
- expo-splash-screen
- expo-apple-authentication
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
9. `ActiveWorkout()` - 13 edges
10. `isEmptySetValue()` - 13 edges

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

### Community 1 - "mock-data.ts"
Cohesion: 0.23
Nodes (13): SetField, SetValues, SessionExercise, createId(), EXERCISES_PER_SESSION, generateMockSessions(), generateSessionExercise(), pickExercises() (+5 more)

### Community 2 - "expo"
Cohesion: 0.07
Nodes (28): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, package, predictiveBackGestureEnabled (+20 more)

### Community 3 - "active.tsx"
Cohesion: 0.08
Nodes (29): styles, ActionSheet(), ActionSheetAction, ActionSheetProps, styles, formatRest(), RestTimerBar(), RestTimerBarProps (+21 more)

### Community 4 - "theme.ts"
Cohesion: 0.11
Nodes (31): ActiveSessionExercise, ActiveWorkoutState, CloudBackup, ExerciseType, PendingSwap, TrainingPlan, WorkoutSession, createId() (+23 more)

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
Nodes (9): expo, expo-status-bar, expo-symbols, dependencies, expo, expo-status-bar, expo-symbols, react-dom (+1 more)

### Community 10 - "Welcome to your Expo app 👋"
Cohesion: 0.33
Nodes (5): Get a fresh project, Get started, Join the community, Learn more, Welcome to your Expo app 👋

### Community 12 - "useWorkout"
Cohesion: 0.10
Nodes (36): ExerciseLibrary(), styles, plugins, MaxLift, Index(), LINK_HIT_SLOP, styles, styles (+28 more)

### Community 25 - "history.tsx"
Cohesion: 0.07
Nodes (56): ExerciseDetail(), HistoryEntry, styles, collectMaxLifts(), collectWeeklyVolume(), formatExactVolume(), formatVolume(), formatWeekLabel() (+48 more)

## Knowledge Gaps
- **153 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+148 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `expo` connect `expo` to `useWorkout`?**
  _High betweenness centrality (0.098) - this node is a cross-community bridge._
- **Why does `plugins` connect `useWorkout` to `expo`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **Why does `expo-router` connect `useWorkout` to `history.tsx`, `active.tsx`, `settings.tsx`?**
  _High betweenness centrality (0.091) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _153 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.07657657657657657 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11428571428571428 - nodes in this community are weakly interconnected._