# Graph Report - moja-pierwsza-apka  (2026-08-03)

## Corpus Check
- 36 files · ~158,936 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 265 nodes · 482 edges · 35 communities (11 shown, 24 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ef86af3a`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- active.tsx
- theme.ts
- expo
- useWorkout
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
- expo-status-bar
- expo-symbols
- expo-system-ui
- @expo/vector-icons
- expo-web-browser
- react
- react-dom
- react-native
- @react-native-async-storage/async-storage
- react-native-gesture-handler
- react-native-reanimated
- react-native-screens
- react-native-web
- react-native-worklets
- @react-navigation/bottom-tabs
- @react-navigation/elements
- @react-navigation/native

## God Nodes (most connected - your core abstractions)
1. `useWorkout()` - 23 edges
2. `Colors` - 18 edges
3. `Spacing` - 16 edges
4. `expo` - 14 edges
5. `expo-router` - 13 edges
6. `BorderRadius` - 12 edges
7. `Exercise` - 12 edges
8. `getSetFields()` - 10 edges
9. `usePlanEditor()` - 9 edges
10. `Project: Workout Tracker (Mobile App)` - 9 edges

## Surprising Connections (you probably didn't know these)
- `ExerciseLibrary()` --calls--> `useWorkout()`  [EXTRACTED]
  app/exercises/index.tsx → hooks/use-workout.tsx
- `ExerciseSelect()` --calls--> `useWorkout()`  [EXTRACTED]
  app/workout/select.tsx → hooks/use-workout.tsx
- `HistoryEntry` --references--> `SetEntry`  [EXTRACTED]
  app/exercises/[id].tsx → constants/theme.ts
- `ExerciseDetail()` --calls--> `useWorkout()`  [EXTRACTED]
  app/exercises/[id].tsx → hooks/use-workout.tsx
- `HistoryDashboard()` --calls--> `useWorkout()`  [EXTRACTED]
  app/history.tsx → hooks/use-workout.tsx

## Import Cycles
- None detected.

## Communities (35 total, 24 thin omitted)

### Community 0 - "active.tsx"
Cohesion: 0.11
Nodes (33): ExerciseDetail(), HistoryEntry, styles, ActiveWorkout(), styles, styles, WorkoutDetail(), ExerciseNameLink() (+25 more)

### Community 1 - "theme.ts"
Cohesion: 0.11
Nodes (26): ExerciseLibrary(), styles, plugins, findMaxWeightForExercise(), HistoryDashboard(), styles, ExerciseSelect(), styles (+18 more)

### Community 2 - "expo"
Cohesion: 0.08
Nodes (25): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, predictiveBackGestureEnabled, reactCompiler (+17 more)

### Community 3 - "useWorkout"
Cohesion: 0.14
Nodes (20): Index(), LINK_HIT_SLOP, styles, CreatePlan(), styles, PlanDetail(), styles, Button() (+12 more)

### Community 4 - "use-workout.tsx"
Cohesion: 0.15
Nodes (18): ActiveWorkoutState, ExerciseType, TrainingPlan, WorkoutSession, createId(), LegacyTrainingPlan, migratePlans(), STORAGE_KEYS (+10 more)

### Community 5 - "package.json"
Cohesion: 0.10
Nodes (19): eslint, eslint-config-expo, devDependencies, eslint, eslint-config-expo, @types/react, typescript, main (+11 more)

### Community 6 - "settings.tsx"
Cohesion: 0.22
Nodes (9): formatDuration(), SettingsScreen(), styles, Settings, DEFAULT_SETTINGS, REST_DURATION_OPTIONS, SettingsContext, SettingsContextType (+1 more)

### Community 7 - "Project: Workout Tracker (Mobile App)"
Cohesion: 0.17
Nodes (11): 1. Project Overview, 2. Tech Stack, 3. Strict Architectural & Coding Rules, 4. App Architecture & Directory Structure, 5. Core Data Types Reference, 6. Known Patterns & Gotchas (Crucial), 7. Current Status & Known Issues (Follow-ups), 🤖 AI Assistant Guidelines (Claude.md) (+3 more)

### Community 8 - "include"
Cohesion: 0.18
Nodes (10): expo-env.d.ts, expo/tsconfig.base, .expo/types/**/*.ts, **/*.ts, **/*.tsx, compilerOptions, paths, strict (+2 more)

### Community 9 - "dependencies"
Cohesion: 0.29
Nodes (7): expo, expo-constants, dependencies, expo, expo-constants, react-native-safe-area-context, react-native-safe-area-context

### Community 10 - "Welcome to your Expo app 👋"
Cohesion: 0.33
Nodes (5): Get a fresh project, Get started, Join the community, Learn more, Welcome to your Expo app 👋

## Knowledge Gaps
- **118 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+113 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **24 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `expo-router` connect `theme.ts` to `active.tsx`, `useWorkout`, `settings.tsx`?**
  _High betweenness centrality (0.107) - this node is a cross-community bridge._
- **Why does `expo` connect `expo` to `theme.ts`?**
  _High betweenness centrality (0.104) - this node is a cross-community bridge._
- **Why does `plugins` connect `theme.ts` to `expo`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _118 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.10609756097560975 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.11260504201680673 - nodes in this community are weakly interconnected._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._