import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useCallback, useEffect, useRef } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import { Colors } from "../constants/theme";
import { AuthProvider, useAuth } from "../hooks/use-auth";
import { SettingsProvider } from "../hooks/use-settings";
import { WorkoutProvider } from "../hooks/use-workout";

// Held until the stored session has been read, so the app never paints Home for
// a signed-out user (or the login screen for a signed-in one) on cold start.
//
// Rejects rather than resolving if the native splash is already gone (a fast
// reload can beat this call), and an unhandled rejection at module scope takes
// the app down before it renders - so it is caught here too.
SplashScreen.preventAutoHideAsync().catch(() => {
  /* Splash already dismissed by the OS; nothing to hold. */
});

function RootNavigator() {
  const { user, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  // The guard effect below has to re-run on every navigation (`segments` is a
  // fresh object each time the route changes), but the splash may only be
  // dismissed once per app lifecycle - a second hideAsync() rejects with
  // "No native splash screen registered for given view controller".
  const isSplashHidden = useRef(false);

  const hideSplash = useCallback(async () => {
    if (isSplashHidden.current) return;
    // Set before awaiting, not after: two calls in the same tick would both
    // clear a flag that was only flipped once the first had already resolved.
    isSplashHidden.current = true;

    try {
      await SplashScreen.hideAsync();
    } catch (e) {
      // Deliberately swallowed. A sync try/catch would NOT catch this - the
      // failure arrives as a promise rejection, which is exactly what was
      // crashing the app. The splash is gone either way (the native view
      // controller can tear it down itself mid modal transition), so there is
      // nothing to recover; log it rather than hiding a real error entirely.
      console.warn('Splash screen was already dismissed', e);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    // `<Stack.Screen>` children only supply options - they do not unregister
    // routes - so swapping the two trees below is not on its own a guard: a
    // cold start still resolves to `/`, and a deep link could still reach
    // `/settings`. This effect is what actually enforces the boundary.
    const isOnLogin = segments[0] === 'login';

    if (!user && !isOnLogin) {
      // The exception to the no-`router.replace()` rule in CLAUDE.md section 3:
      // that rule is about *returning home*, where replace stacks a duplicate
      // Home. Here we are swapping the single root entry, and the signed-out
      // screen must not stay behind us in the back stack.
      router.replace('/login');
    } else if (user && isOnLogin) {
      router.replace('/');
    } else {
      // Only once the route agrees with the auth state - hiding earlier would
      // reveal the frame we are about to redirect away from. Idempotent, so
      // the navigations that re-run this effect can't re-dismiss the splash.
      void hideSplash();
    }
  }, [isLoaded, user, segments, router, hideSplash]);

  if (!isLoaded) return null;

  if (!user) {
    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="login" />
      </Stack>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: {
          backgroundColor: Colors.background,
        },
        headerTintColor: Colors.text,
        headerShadowVisible: false,
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      {/* Declared in the signed-in tree too. The moment `user` lands this Stack
          commits while navigation is still on `login`, and expo-router resolves
          that route from the filesystem either way - without this it would
          render with a nav bar titled "login" until the redirect below fires. */}
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="index" options={{ title: "Fitness" }} />
      <Stack.Screen name="workout/active" options={{ presentation: 'fullScreenModal', headerShown: false }} />
      <Stack.Screen name="workout/select" options={{ presentation: 'modal', title: 'Add Exercise' }} />
      <Stack.Screen name="plans/create" options={{ presentation: 'modal', title: 'New Plan' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    // Outermost wrapper, and it has to be here: expo-router/entry does NOT
    // provide one, and without it react-native-gesture-handler's gestures (the
    // swipe-to-delete on each set row in workout/active.tsx) are dead on
    // Android. `flex: 1` is required - it defaults to auto and would collapse
    // the whole app to zero height.
    <GestureHandlerRootView style={{ flex: 1 }}>
      {/* Explicit provider so useSafeAreaInsets() is reliable everywhere - notably
          in workout/active.tsx, a headerShown:false fullScreenModal that has to
          inset itself. Without it, insets could read 0 and jam content under the notch. */}
      <SafeAreaProvider>
        {/* Outermost of the three providers: the navigator it gates wraps every other screen. */}
        <AuthProvider>
          <SettingsProvider>
            <WorkoutProvider>
              {/* Wraps both branches, so the login screen is dark too. */}
              <ThemeProvider value={DarkTheme}>
                <RootNavigator />
                <StatusBar style="light" />
              </ThemeProvider>
            </WorkoutProvider>
          </SettingsProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
