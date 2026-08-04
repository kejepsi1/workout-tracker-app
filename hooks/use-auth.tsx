import AsyncStorage from '@react-native-async-storage/async-storage';
import * as AppleAuthentication from 'expo-apple-authentication';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { AuthProviderId, AuthUser } from '../constants/theme';

const STORAGE_KEY = '@workout_tracker_auth';

/**
 * True only inside the Expo Go client.
 *
 * `Constants.appOwnership` is deprecated in SDK 54 in favour of
 * `executionEnvironment`. A dev build reports `bare` and a store build reports
 * `standalone`, so the bypass below is structurally unreachable in anything
 * shipped - it cannot become a production auth hole.
 */
export const IS_EXPO_GO = Constants.executionEnvironment === ExecutionEnvironment.StoreClient;

// Stable id on purpose: cloud sync keys the remote record by user id, so a
// fixed one means the mock backup survives sign-out/sign-in and app reloads.
const DEV_USER: Omit<AuthUser, 'provider'> = {
  id: 'dev-user',
  name: 'Dev Tester',
  email: 'dev@workouttracker.test',
};

const createDevUser = (provider: AuthProviderId): AuthUser => ({ ...DEV_USER, provider });

/**
 * Client ids from the Google Cloud console (APIs & Services -> Credentials).
 *
 * `iosClientId` is the iOS OAuth client; `webClientId` is the *Web* client and
 * is what mints the `idToken` a backend can verify - without it `signIn()`
 * resolves with a null token and server-side verification is impossible.
 */
export const GOOGLE_SIGN_IN_CONFIG = {
  iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
  scopes: ['profile', 'email'],
};

type GoogleSigninModule = typeof import('@react-native-google-signin/google-signin');

let googleModule: GoogleSigninModule | null = null;

/**
 * Loads Google Sign-In on demand, configuring it once.
 *
 * Deliberately NOT a static import. The library calls
 * `TurboModuleRegistry.getEnforcing('RNGoogleSignin')` at the top level of its
 * own entry point, which throws on any binary that doesn't contain the native
 * module - notably Expo Go. A static import therefore fails while `_layout.tsx`
 * is being required, taking the entire app down (expo-router then reports the
 * layout as "missing the required default export", which is the symptom, not
 * the cause). Deferring it confines the failure to the Google button.
 */
const loadGoogle = (): GoogleSigninModule => {
  if (!googleModule) {
    const { iosClientId, webClientId } = GOOGLE_SIGN_IN_CONFIG;
    // EXPO_PUBLIC_* vars are inlined at bundle time, so an unset id cannot be
    // recovered at runtime - it needs a rebuild, and saying so here is the only
    // thing that distinguishes this from a network failure.
    if (!iosClientId || !webClientId) {
      throw new Error(
        'Google Sign-In is not configured. Set EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID and ' +
          'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID (.env for local dev, the profile\'s `env` block ' +
          'in eas.json for cloud builds), then rebuild.'
      );
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const loaded: GoogleSigninModule = require('@react-native-google-signin/google-signin');
    // Configure before the first call so it can never race an unconfigured
    // client. Uses the narrowed locals, not the exported object, whose fields
    // are `string | undefined` straight off process.env.
    loaded.GoogleSignin.configure({ ...GOOGLE_SIGN_IN_CONFIG, iosClientId, webClientId });
    googleModule = loaded;
  }
  return googleModule;
};

interface AuthContextType {
  /** Null when signed out. */
  user: AuthUser | null;
  /** False until AsyncStorage has been read; the root layout holds the splash on it. */
  isLoaded: boolean;
  /**
   * Which provider's native sheet is currently open, or null.
   *
   * Deliberately not a bare `isSigningIn` boolean: the login screen has two
   * controls, and a shared flag would spin the Google button while Apple's
   * sheet is up.
   */
  signingInWith: AuthProviderId | null;
  /** Resolves to null if the user dismissed the native sheet; throws on real failures. */
  signInWithApple: () => Promise<AuthUser | null>;
  signInWithGoogle: () => Promise<AuthUser | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const readStoredUser = async (): Promise<AuthUser | null> => {
  const stored = await AsyncStorage.getItem(STORAGE_KEY);
  return stored ? (JSON.parse(stored) as AuthUser) : null;
};

/**
 * MOCK backend exchange.
 *
 * The real implementation POSTs the provider's identity token to our server,
 * which verifies the signature against Apple's/Google's public keys and returns
 * our own session. Until that exists we trust the native credential as-is and
 * treat the local profile as the session - so nothing here is a security
 * boundary, it only decides which screen renders.
 */
const verifyWithBackend = async (user: AuthUser, _identityToken: string | null): Promise<AuthUser> => user;

/**
 * The signed-in user.
 *
 * A context rather than a bare hook for the same reason as `use-settings`: the
 * root layout switches navigators on it while the settings screen signs out,
 * and two independent copies would disagree the instant either changed.
 *
 * Unlike settings this persists imperatively at the three call sites that
 * mutate it, rather than through a reactive effect. There is no equivalent of
 * `updateSettings` being patched from a dozen screens, and writing on every
 * render of `user` would risk the hydration pass racing a fresh sign-in.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [signingInWith, setSigningInWith] = useState<AuthProviderId | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      try {
        setUser(await readStoredUser());
      } catch (e) {
        console.error('Failed to load auth session', e);
      } finally {
        setIsLoaded(true);
      }
    };
    loadUser();
  }, []);

  const persist = useCallback(async (next: AuthUser) => {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setUser(next);
    return next;
  }, []);

  const signInWithApple = useCallback(async () => {
    setSigningInWith('apple');
    try {
      // Expo Go has no Apple Authentication native module, so the real call
      // would reject before showing anything. Resolve a fixed dev identity
      // instead so the protected routing and cloud sync are still testable.
      if (IS_EXPO_GO) {
        console.warn('[auth] Expo Go: bypassing native Apple sign-in, using mock user.');
        return await persist(createDevUser('apple'));
      }

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      // Apple hands over the name and email on the FIRST authorization only;
      // every sign-in after that returns null for both. Falling back to what we
      // already stored is what stops a sign-out/sign-in cycle from blanking the
      // profile - a real backend would persist them server-side on first sight.
      const previous = await readStoredUser();
      const fullName = [credential.fullName?.givenName, credential.fullName?.familyName]
        .filter(Boolean)
        .join(' ');

      const next: AuthUser = {
        id: credential.user,
        name: fullName || previous?.name || 'Athlete',
        email: credential.email ?? previous?.email ?? '',
        provider: 'apple',
      };

      return await persist(await verifyWithBackend(next, credential.identityToken));
    } catch (e) {
      // Dismissing the sheet is a normal outcome, not an error to surface.
      if ((e as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null;
      throw e;
    } finally {
      setSigningInWith(null);
    }
  }, [persist]);

  const signInWithGoogle = useCallback(async () => {
    setSigningInWith('google');
    try {
      // Same bypass as Apple - loadGoogle() would throw on the missing
      // RNGoogleSignin TurboModule before any sheet could open.
      if (IS_EXPO_GO) {
        console.warn('[auth] Expo Go: bypassing native Google sign-in, using mock user.');
        return await persist(createDevUser('google'));
      }

      const { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } = loadGoogle();

      await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      const response = await GoogleSignin.signIn();
      // v13+ resolves with a discriminated union instead of throwing on cancel.
      if (!isSuccessResponse(response)) return null;

      const { user: googleUser, idToken } = response.data;
      const next: AuthUser = {
        id: googleUser.id,
        name: googleUser.name ?? 'Athlete',
        email: googleUser.email ?? '',
        provider: 'google',
      };

      return await persist(await verifyWithBackend(next, idToken));
    } catch (e) {
      // loadGoogle() can itself throw when the native module is absent, so the
      // helpers may not exist by the time we get here - rethrow in that case.
      if (googleModule?.isErrorWithCode(e) && e.code === googleModule.statusCodes.SIGN_IN_CANCELLED) {
        return null;
      }
      throw e;
    } finally {
      setSigningInWith(null);
    }
  }, [persist]);

  const signOut = useCallback(async () => {
    try {
      // Apple exposes no sign-out API - revoking is done from iOS Settings - so
      // dropping the stored session is all there is to do on that side.
      // Skipped in Expo Go: the session there is a mock, and loadGoogle() would
      // throw on the absent native module for no benefit.
      if (user?.provider === 'google' && !IS_EXPO_GO) {
        // Signing in proves the native module exists, but `googleModule` is
        // null again after a reload, so this may need to load it. Any failure
        // is caught below and the local session is cleared regardless.
        await loadGoogle().GoogleSignin.signOut();
      }
    } catch (e) {
      console.error('Failed to sign out of Google', e);
    } finally {
      // Clear locally regardless: a failed provider call must not strand the
      // user in a session they asked to end.
      await AsyncStorage.removeItem(STORAGE_KEY);
      setUser(null);
    }
  }, [user]);

  return (
    <AuthContext.Provider
      value={{ user, isLoaded, signingInWith, signInWithApple, signInWithGoogle, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
