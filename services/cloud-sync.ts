import AsyncStorage from '@react-native-async-storage/async-storage';
import { CloudBackup, TrainingPlan, WorkoutSession } from '../constants/theme';

/**
 * Cloud backup of a user's training data.
 *
 * MOCKED. Every call resolves off a `setTimeout` against an in-memory Map, so
 * nothing leaves the device and the "cloud" is emptied on reload. The point of
 * this module is the seam: `use-workout.tsx` talks only to these three
 * functions, so swapping in Firebase/Supabase means rewriting the two network
 * bodies and nothing else.
 */

/** Stands in for network round-trip time so callers can't accidentally rely on sync resolution. */
const MOCK_LATENCY_MS = 600;

/**
 * Where the fake remote records live, keyed by user id.
 *
 * Its own AsyncStorage key, deliberately separate from the app's `plans` and
 * `sessions` keys: this stands in for *another device's* copy, so sharing
 * storage with the local cache would make every merge a no-op and hide exactly
 * the bugs the merge logic exists to prevent.
 *
 * Persisted rather than held in memory so a Metro reload doesn't silently empty
 * the cloud - an in-memory Map makes pullCloudData() always return null after a
 * reload, leaving the merge and account-switch paths untestable.
 *
 * A real backend replaces all of this; nothing outside this module may read it.
 */
const MOCK_STORE_KEY = '@workout_tracker_mock_cloud';

type MockRemoteStore = Record<string, CloudBackup>;

const readMockStore = async (): Promise<MockRemoteStore> => {
  try {
    const raw = await AsyncStorage.getItem(MOCK_STORE_KEY);
    return raw ? (JSON.parse(raw) as MockRemoteStore) : {};
  } catch (e) {
    console.error('[cloud-sync] mock store unreadable, treating as empty', e);
    return {};
  }
};

const writeMockStore = async (store: MockRemoteStore): Promise<void> => {
  try {
    await AsyncStorage.setItem(MOCK_STORE_KEY, JSON.stringify(store));
  } catch (e) {
    console.error('[cloud-sync] mock store unwritable', e);
  }
};

/** Test helper: wipes the fake cloud so a first-sync flow can be replayed. */
export async function resetMockCloud(): Promise<void> {
  await AsyncStorage.removeItem(MOCK_STORE_KEY);
  console.log('[cloud-sync] mock cloud cleared');
}

/** The locally-held data a push sends up. Typed rather than `any` so a shape change fails at compile time. */
export interface LocalWorkoutData {
  plans: TrainingPlan[];
  sessions: WorkoutSession[];
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Uploads the device's current data, overwriting the user's remote record.
 *
 * Last-write-wins by design: the merge happens on pull, so by the time anything
 * is pushed the local copy is already the reconciled one.
 */
export async function pushLocalDataToCloud(
  userId: string,
  data: LocalWorkoutData
): Promise<CloudBackup> {
  const payload: CloudBackup = {
    plans: data.plans,
    sessions: data.sessions,
    // Stamped here rather than by the caller - this is the service's clock.
    lastSyncedAt: new Date().toISOString(),
  };

  console.log('[cloud-sync] push →', {
    userId,
    plans: payload.plans.length,
    sessions: payload.sessions.length,
  });

  await sleep(MOCK_LATENCY_MS);
  const store = await readMockStore();
  await writeMockStore({ ...store, [userId]: payload });

  console.log('[cloud-sync] push ok', payload.lastSyncedAt);
  return payload;
}

/** Fetches the user's remote record, or null when they have never synced. */
export async function pullCloudData(userId: string): Promise<CloudBackup | null> {
  console.log('[cloud-sync] pull ←', { userId });

  await sleep(MOCK_LATENCY_MS);
  const store = await readMockStore();
  const remote = store[userId] ?? null;

  console.log('[cloud-sync] pull ok', remote ? {
    plans: remote.plans.length,
    sessions: remote.sessions.length,
  } : 'no remote record');

  return remote;
}

/**
 * Reconciles a remote backup with what is already on the device.
 *
 * Additive union keyed by id, local winning any collision. Additive because the
 * failure we care about is losing a logged workout - duplicating one is
 * recoverable, deleting one is not.
 *
 * KNOWN LIMITATION: a session deleted on this device but still present in the
 * remote record is resurrected by the union. Distinguishing "deleted here" from
 * "created on another device" needs tombstones or a per-record `updatedAt`,
 * which in turn needs a real backend. Revisit when this stops being a mock.
 */
export function mergeCloudData(local: LocalWorkoutData, remote: CloudBackup): LocalWorkoutData {
  return {
    plans: unionById(local.plans, remote.plans),
    // Re-sorted because the merge interleaves remote sessions into a list the
    // rest of the app requires to be newest-first (see CLAUDE.md - callers
    // slice from the front rather than sorting).
    sessions: unionById(local.sessions, remote.sessions).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    ),
  };
}

/** Local entries take precedence; remote-only entries are appended. */
function unionById<T extends { id: string }>(local: T[], remote: T[]): T[] {
  const merged = [...local];
  const seen = new Set(local.map(item => item.id));

  for (const item of remote) {
    if (!seen.has(item.id)) {
      merged.push(item);
      seen.add(item.id);
    }
  }

  return merged;
}
