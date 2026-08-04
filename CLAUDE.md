# 🤖 AI Assistant Guidelines (Claude.md)
# Project: Workout Tracker (Mobile App)

Welcome! You are an AI assistant helping to build the **Workout Tracker**, a native iOS mobile application for advanced strength training tracking. This document contains the critical context, architectural rules, and established patterns you must follow when generating or modifying code for this project.

---

## 1. Project Overview
The app is tailored for training focused on building explosive power, maximizing vertical jump, and maintaining core stability.
*   **Main exercises & modules:** Compound/Olympic lifts (Power Cleans, Back Squats, RDLs) and Core stability (Stuart McGill's Protocol).
*   **Target Platform:** iOS (Apple ecosystem). All UI/UX design should align with standard iOS patterns (smooth animations, proper margins, clean typography).

## 2. Tech Stack
*   **Framework:** React Native
*   **Environment:** Expo (SDK 54)
*   **Navigation:** Expo Router (File-based routing)
*   **State Management:** React Hooks (`useState`, `useEffect`) via a custom global context (`hooks/use-workout.tsx`).
*   **Persistence:** `AsyncStorage` (No external database yet).
*   **Data Source:** Local JSON (`constants/exercise-library.json`), adapted into the app's internal shape via `hooks/use-workout-store.ts`.

---

## 3. Strict Architectural & Coding Rules

When asked to generate or modify code, you **MUST** strictly adhere to the following rules:

1.  **Expo Router Only:** We use modern file-based navigation (the `app` folder). **DO NOT** generate code for legacy `React Navigation` (no `NavigationContainer`, no `createStackNavigator`).
2.  **Clean Code:** Always separate business logic (e.g., saving data, calculations) from the UI. Create small, reusable components (e.g., `ExerciseListItem`).
3.  **Modern React:** Use ONLY Functional Components and standard Hooks. No Class components.
4.  **No Hallucinating API methods:** Do not invent non-existent library methods or algorithms. If you are unsure, state it directly.
5.  **Source of Truth for Data Types:** `constants/theme.ts` is the SINGLE source of truth for every shared TypeScript interface (`Exercise`, `WorkoutSession`, `TrainingPlan`, `SetEntry`, `ActiveWorkoutState`, etc.) and design token (`Colors`, `Spacing`, `BorderRadius`). **Never assume its contents; always verify if unsure.** Do not use hardcoded hex values or magic numbers in components.
6.  **Navigation Stack Management:** **DO NOT** use `router.replace()` to go home — it pushes a *new* instance of the route and silently stacks duplicate screens. Instead:
    *   To pop one screen (e.g. Home after deleting a session), use `router.back()`.
    *   To return to Home from an arbitrary depth (e.g. finishing/discarding a workout, which may have been launched from `plans/[id]` rather than Home), use `router.dismissAll()` — it pops the stack back to its first screen. Guard with `router.canDismiss()` and fall back to `router.navigate('/')`. See `goHome()` in `app/workout/active.tsx`.

---

## 4. App Architecture & Directory Structure

```text
├── app/
│   ├── _layout.tsx           # Root layout, ThemeProvider (DarkTheme), Stack definitions
│   ├── index.tsx             # Dashboard (Home): Start Workout, Plans, 5 recent sessions
│   ├── history.tsx           # Training History: Aggregate stats + full session list
│   ├── settings.tsx          # Preferences: rest timer, pre-fill toggle, data export
│   ├── exercises/
│   │   ├── index.tsx         # Browse/search all exercises (search + muscle filter)
│   │   └── [id].tsx          # Exercise detail (instructions, PRs, full history)
│   ├── plans/
│   │   ├── create.tsx        # Builder for new Training Plans (name + target sets)
│   │   └── [id].tsx          # View/edit a plan, Delete Plan, Start Workout
│   └── workout/
│       ├── [id].tsx          # View completed session details / delete session
│       ├── active.tsx        # Active session tracker (timer, sets, reps, inputs)
│       └── select.tsx        # Modal to browse EXERCISE_LIBRARY & add to pendingExercises
├── components/
│   ├── Button.tsx            # THE button: primary/secondary/danger, 44pt target
│   ├── ExerciseListItem.tsx  # Shared exercise row (name, tags, chevron)
│   ├── ExerciseNameLink.tsx  # Tappable exercise name -> /exercises/[id] detail
│   ├── PlanExerciseEditor.tsx # Shared plan exercise block (target set rows, add/remove set)
│   ├── RestTimerBar.tsx      # Sticky rest countdown banner w/ Skip (active workout only)
│   └── SetValueInput.tsx     # Numeric set field (weight/reps/duration) w/ clear-on-focus
├── constants/
│   ├── theme.ts              # UI tokens (Colors, Spacing) & ALL core TS interfaces
│   ├── set-values.ts         # What counts as an "empty" set value + plan-set normalizer
│   ├── exercise-fields.ts    # Which set fields each exercise `category` logs + labels/units
│   └── exercise-library.json # Raw external exercise dataset
├── services/
│   └── cloud-sync.ts         # Cloud backup seam (MOCKED) + merge reconciliation
├── utils/
│   └── warmup-calculator.ts  # Pure warm-up ramp math (% progression, 2.5kg plate rounding)
├── hooks/
│   ├── use-auth.tsx          # Global Auth Context (Apple/Google) + session persistence
│   ├── use-workout.tsx       # Global State Context + AsyncStorage persistence
│   ├── use-settings.tsx      # Global Settings Context + AsyncStorage persistence
│   ├── use-rest-timer.ts     # Rest countdown (deadline-based, vibrates on zero)
│   ├── use-focus-scroll.ts   # Scrolls a focused input's whole block into view
│   ├── use-plan-editor.ts    # Shared plan form state (create + edit screens)
│   └── use-workout-store.ts  # Adapts external JSON into app's Exercise[] shape
```

### Navigation Presentation Notes
*   **Modals:** `/workout/select` and `/plans/create` use modal presentation. `/workout/active` uses `fullScreenModal` (`headerShown: false`).
*   **Unregistered Routes:** `/workout/[id]`, `/plans/[id]`, `/history`, `/settings`, `/exercises`, `/exercises/[id]` are dynamically pushed without strict registration in `_layout.tsx`'s `<Stack>`, setting their titles via inline `<Stack.Screen options={{ title: ... }} />`. `index.tsx` also uses an inline `<Stack.Screen>` to add its `headerRight` gear icon, which merges with the `title` registered in `_layout.tsx`.
*   **Typed Routes are ON:** `app.json` enables `experiments.typedRoutes`, so dynamic pushes must use the object form — `router.push({ pathname: '/plans/[id]', params: { id } })` — not a template literal.

---

## 5. Core Data Types Reference
*(Note: Always check `constants/theme.ts` for the latest implementation)*

```ts
export type ExerciseType = 'strength' | 'cardio';

export interface Exercise {
  id: string;
  name: string;
  type: ExerciseType;   // coarse split, used for theming
  category: string;     // raw dataset category - decides which set fields are logged
  icon: string;
  primaryMuscle: string;
  secondaryMuscles: string[];
  instructions?: string[];
}

export interface SetEntry {
  id: string;
  weight?: number;    // for strength
  reps?: number;      // for strength
  duration?: number;  // for cardio (seconds)
  distance?: number;  // for cardio (km) - pending UI implementation
  isCompleted: boolean;
}

export interface SessionExercise {
  id: string;
  exerciseId: string;
  sets: SetEntry[];
}

// A plan's target set - SetEntry minus the runtime-only `isCompleted`
export interface PlanSet {
  id: string;
  weight?: number;    // target for strength
  reps?: number;      // target for strength
  duration?: number;  // target for cardio (seconds)
  distance?: number;  // target for cardio (km) - pending UI implementation
}

export interface PlanExercise {
  id: string;
  exerciseId: string;
  sets: PlanSet[];
}

export interface TrainingPlan {
  id: string;
  name: string;
  exercises: PlanExercise[];
}

export interface Settings {
  isRestTimerEnabled: boolean;   // default true
  restTimerDuration: number;     // seconds, default 90
  vibrateOnRestComplete: boolean;// default true
  autoFillFromHistory: boolean;  // default true
}

export interface WorkoutSession {
  id: string;
  date: string;
  duration: number; // seconds
  planId?: string;
  exercises: SessionExercise[];
}
```

---

## 6. Known Patterns & Gotchas (Crucial)

*   **Settings are a Context, not a local hook:** `hooks/use-settings.tsx` mirrors `use-workout.tsx` — a provider in `_layout.tsx` plus a `useSettings()` accessor. It has to be global: `settings.tsx` writes values that `workout/active.tsx` reads, and two independent copies would disagree the moment a preference changed mid-session. Hydration spreads stored values **over** `DEFAULT_SETTINGS`, so adding a new preference doesn't read `undefined` on installs persisted before that field existed. The `Settings` interface itself lives in `theme.ts` with every other shared type (rule 5); only `DEFAULT_SETTINGS` and `REST_DURATION_OPTIONS` live in the hook.
*   **Preferences gate behaviour at a single choke point each:** `isRestTimerEnabled`/`restTimerDuration` are read in `toggleSetCompleted`, `vibrateOnRestComplete` is passed into `useRestTimer` (which holds it in a ref — the countdown effect only re-runs on deadline change, so reading the prop directly would pin its value at rest-start), and `autoFillFromHistory` short-circuits `getSuggestedSet`. **Turning off pre-fill must not disable plan targets** — `buildSetsFromPlan` only consults `getSuggestedSet` for fields the plan leaves empty, so explicit targets still apply.
*   **`pendingExercises` is a shared scratch buffer:** Both the plan editors and "Add exercise mid-workout" write to this via `addPendingExercise`. The consumer is responsible for draining/clearing it. `active.tsx` and `use-plan-editor.ts` move them into their own state and clear it; `index.tsx` clears it defensively on Home focus.
*   **Plans carry targets, not just exercise ids:** A `TrainingPlan` owns full `PlanExercise[] → PlanSet[]`. Starting a plan therefore does **not** go through `pendingExercises` (that would drop the targets): `startPlan(plan)` only arms `activePlanId`, and `active.tsx` reads the plan off `plans` in its mount effect and copies each `PlanSet` into `activeWorkout` with `_isSuggested: true`.
*   **`_isSuggested` sets are placeholders, not logged work:** They render greyed out and `handleFinish` discards any that the user never edited or ticked off. This is what keeps a plan's targets from being silently saved as if they'd been performed.
*   **Empty means `undefined`, never `0`:** `weight`/`reps`/`duration` are optional everywhere for a reason. Never initialize a new `PlanSet` or `SetEntry` with `0` — a stored `0` reads as a deliberate target and suppresses the history lookup, which is exactly the bug where plan-started workouts opened full of zeroes. Use `isEmptySetValue()` from `constants/set-values.ts` for the check (it treats `0`, `null` and `undefined` alike) and `normalizePlanSet()` to strip zeroes before persisting a plan.
*   **A plan's targets are a partial override, not a replacement:** `buildSetsFromPlan()` in `active.tsx` fills each field from the plan only when the plan actually prescribes it, and falls back to `getSuggestedSet()` otherwise. Build the sets in index order — `getSuggestedSet`'s second fallback reads the preceding set.
*   **Legacy plan migration:** `use-workout.tsx` runs `migratePlans()` on load to rehydrate plans persisted under the old `exerciseIds: string[]` shape. Keep it as long as old installs may exist.
*   **One editor, two screens:** `plans/create.tsx` and `plans/[id].tsx` share all form state via `usePlanEditor()` and all row UI via `<PlanExerciseEditor />`. Add plan-editing features there, not in either screen.
*   **`sessions` array is Newest-First:** `saveSession` *prepends* (`[session, ...prev]`). Do not re-sort it if you need the most recent sessions; just slice from the front.
*   **Initialization Effects:** "Initialize if empty" effects must run ONCE on mount. Do not put the state they update (like `activeWorkout`) in the dependency array, otherwise clearing the state on finish/discard will re-trigger the effect and silently create a blank workout. Use functional `setState`.
*   **`category` decides the columns, `type` only decides the theming:** `ExerciseType` is a coarse `'strength' | 'cardio'` binary and is *not* enough to know what a set looks like — the dataset has 7 categories. `getSetFields(category)` in `constants/exercise-fields.ts` is the single source of truth: `strength`/`powerlifting` → weight + reps, `cardio` → duration + distance, `stretching` → duration, `plyometrics` → reps, anything else (incl. `olympic weightlifting`, `strongman`) → weight + reps. The active workout, the plan editor and the session detail view all derive their columns, their history suggestions and their "is this set empty?" check from it, so **never** reintroduce an `isCardio ? duration : weight` ternary — add the category to the map instead. `SET_FIELD_LABELS` / `SET_FIELD_UNITS` / `SET_FIELD_ALLOWS_DECIMAL` live there too (weight and distance take decimals; reps and seconds don't).
*   **Suggestions are field-scoped:** `getSuggestedSet()` copies only the fields the category tracks (via `pickSetFields`), so a stretch suggests last session's hold time instead of dragging a stale weight across. Likewise `buildSetsFromPlan()` merges plan targets per field, so a target stored in a column the category doesn't render is silently ignored — this is why `PlanExerciseEditor` must render the same columns `active.tsx` does.
*   **Adapter Pattern for Exercise Data:** `constants/exercise-library.json` is raw and external. `hooks/use-workout-store.ts` maps it to the app's `Exercise` interface. Nothing else should import the raw JSON directly.
*   **One Button, three variants:** Every action button is `<Button />` — `primary` (filled `Colors.primary`), `secondary` (neutral `Colors.border` outline), `danger` (**outlined** `Colors.error`, not filled: the app's destructive actions have always been red-on-transparent, and a solid red fill beside the neon Finish button reads as an alert). It owns fill, padding, radius, the 44pt minimum target and press feedback; callers pass **layout only** (margins, `flex`) via `style`. `disabled` and `isLoading` both block presses and apply a single opacity — they never stack. Don't hand-roll another `Pressable` with its own padding and radius. Inline *text links* ("New Plan", "Add Set", "View All Analytics") are deliberately not Buttons — they get `hitSlop` to reach 44pt instead, since boxing them would restyle the app.
*   **Safe areas come from `useSafeAreaInsets()`, never a constant:** `SafeAreaProvider` wraps the app in `_layout.tsx`. Bottom-anchored footers use `Math.max(insets.bottom, Spacing.md)` and `workout/active.tsx` — a `headerShown: false` fullScreenModal that must inset itself — uses `insets.top`. A hardcoded `paddingTop: 60` was a guess at one device's notch. **Still to convert:** `plans/[id].tsx`, `settings.tsx`, `workout/[id].tsx` footers.
*   **DRY UI Components:** Do not duplicate the exercise-row UI. Use `<ExerciseListItem />` anytime an exercise needs to be listed with its tags and a chevron.
*   **Naming an exercise = linking to it:** Anywhere an exercise is named inside a workout, plan or logged session, render `<ExerciseNameLink exercise={...} />` rather than a bare `<Text>`. It drills into `/exercises/[id]` with `router.push()` (never `replace`/`back` — the screen underneath has to stay swipe-back-able) and falls back to plain text when the id no longer resolves, which happens whenever the library JSON is trimmed. **Pass typography only** (`fontSize`/`fontWeight`): the component owns its own row layout, so a caller style carrying `flex: 1` or `marginBottom` would land on the inner `Text` and break the row. Note RN's `flexShrink` defaults to `0`, which is why the component sets it explicitly — without it a long exercise name pushes its neighbouring trash icon off the row.
*   **`SetEntry.id` is only unique within its exercise:** every exercise added through the picker starts with a set literally id'd `'1'` (see the `pendingExercises` effect in `active.tsx`), so two exercises in the same session collide. Fine as a React `key` (siblings only), but **never key a session-wide map by `set.id`** — combine it with the `SessionExercise.id`, or use the set index (sets are append-only in the active workout, so indices are stable). `useFocusScroll` keys its row measurements `${exerciseId}:${setIndex}` for exactly this reason.
*   **Never bind a raw `TextInput` straight to a numeric set value:** `value={n.toString()}` renders unlogged values as a literal `"0"`, and typing then *appends* to it (tap "0", type "8", get 80 or 08). Use `<SetValueInput />` — in both the active workout and the plan editor — which keeps a local string draft, shows the `-` placeholder when the value is empty, clears on focus so the first keystroke replaces the value, and only ever commits a parsed number (never `NaN`).

---

## 7. Current Status & Known Issues (Follow-ups)
*   **Data Validation:** `constants/exercise-library.json` must remain strict JSON (no trailing commas), as a single error breaks the entire import.
*   **~~String Matching Fragility~~ (FIXED):** `app/history.tsx` used to match its max-lift stats by exact `name` string (`"Power Cleans"`, `"Back Squats"`). Neither string exists in the dataset — it holds `"Power Clean"` and twelve separate squat variants — so both stats rendered `—` for the life of the screen. `collectMaxLifts()` now groups every logged set by `exerciseId` and resolves the display name from the library, so the dataset's naming conventions can drift without breaking the stats. **Never match an exercise by `name`**: the id is the only thing a persisted session and the library agree on.

*Please keep all these rules in mind when assisting with this project!*

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
