# Graph Report - moja-pierwsza-apka  (2026-08-04)

## Corpus Check
- 43 files · ~164,916 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 314 nodes · 585 edges · 40 communities (14 shown, 26 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.65)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `676091e8`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- active.tsx
- Button.tsx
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
- use-auth.tsx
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
- expo

## God Nodes (most connected - your core abstractions)
1. `useWorkout()` - 23 edges
2. `Colors` - 19 edges
3. `Spacing` - 18 edges
4. `expo` - 14 edges
5. `expo-router` - 13 edges
6. `BorderRadius` - 13 edges
7. `Exercise` - 12 edges
8. `getSetFields()` - 11 edges
9. `ActiveWorkout()` - 10 edges
10. `useAuth()` - 9 edges

## Surprising Connections (you probably didn't know these)
- `LoginScreen()` --calls--> `useAuth()`  [EXTRACTED]
  app/login.tsx → hooks/use-auth.tsx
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

## Communities (40 total, 26 thin omitted)

### Community 0 - "active.tsx"
Cohesion: 0.08
Nodes (38): ExerciseDetail(), HistoryEntry, styles, ActiveWorkout(), styles, styles, WorkoutDetail(), sanitize() (+30 more)

### Community 1 - "Button.tsx"
Cohesion: 0.20
Nodes (9): LoginScreen(), styles, Button(), ButtonProps, ButtonSize, ButtonVariant, styles, VARIANT_CONTAINERS (+1 more)

### Community 2 - "expo"
Cohesion: 0.07
Nodes (28): backgroundColor, backgroundImage, foregroundImage, monochromeImage, adaptiveIcon, edgeToEdgeEnabled, package, predictiveBackGestureEnabled (+20 more)

### Community 3 - "theme.ts"
Cohesion: 0.09
Nodes (43): ExerciseLibrary(), styles, plugins, findMaxWeightForExercise(), HistoryDashboard(), styles, Index(), LINK_HIT_SLOP (+35 more)

### Community 4 - "use-workout.tsx"
Cohesion: 0.15
Nodes (20): RootNavigator(), ActiveWorkoutState, CloudBackup, WorkoutSession, useAuth(), createId(), LegacyTrainingPlan, migratePlans() (+12 more)

### Community 5 - "package.json"
Cohesion: 0.10
Nodes (19): eslint, eslint-config-expo, devDependencies, eslint, eslint-config-expo, @types/react, typescript, main (+11 more)

### Community 6 - "settings.tsx"
Cohesion: 0.19
Nodes (11): formatDuration(), formatLastSynced(), SettingsScreen(), styles, Settings, DEFAULT_SETTINGS, REST_DURATION_OPTIONS, SettingsContext (+3 more)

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

### Community 25 - "use-auth.tsx"
Cohesion: 0.27
Nodes (10): AuthProviderId, AuthUser, AuthContext, AuthContextType, AuthProvider(), GOOGLE_SIGN_IN_CONFIG, GoogleSigninModule, loadGoogle() (+2 more)

### Community 38 - "use-workout-store.tsx"
Cohesion: 0.31
Nodes (8): ExerciseType, EQUIPMENT_ICON_MAP, EXERCISE_LIBRARY, mapCategory(), mapExercise(), mapIcon(), mapType(), RawExercise

## Knowledge Gaps
- **134 isolated node(s):** `name`, `slug`, `version`, `orientation`, `icon` (+129 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **26 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `expo` connect `expo` to `theme.ts`?**
  _High betweenness centrality (0.105) - this node is a cross-community bridge._
- **Why does `plugins` connect `theme.ts` to `expo`?**
  _High betweenness centrality (0.102) - this node is a cross-community bridge._
- **Why does `expo-router` connect `theme.ts` to `active.tsx`, `use-workout.tsx`, `settings.tsx`?**
  _High betweenness centrality (0.096) - this node is a cross-community bridge._
- **What connects `name`, `slug`, `version` to the rest of the system?**
  _134 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `active.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.0841813135985199 - nodes in this community are weakly interconnected._
- **Should `expo` be split into smaller, more focused modules?**
  _Cohesion score 0.06896551724137931 - nodes in this community are weakly interconnected._
- **Should `theme.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.09225589225589226 - nodes in this community are weakly interconnected._