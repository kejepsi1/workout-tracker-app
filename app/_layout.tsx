import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import { Colors } from "../constants/theme";
import { AuthProvider, useAuth } from "../hooks/use-auth";
import { SettingsProvider } from "../hooks/use-settings";
import { WorkoutProvider } from "../hooks/use-workout";

// Held until the stored session has been read, so the app never paints Home for
// a signed-out user (or the login screen for a signed-in one) on cold start.
SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, isLoaded } = useAuth();
  const segments = useSegments();
  const router = useRouter();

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
      // reveal the frame we are about to redirect away from.
      SplashScreen.hideAsync();
    }
  }, [isLoaded, user, segments, router]);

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
    // Explicit provider so useSafeAreaInsets() is reliable everywhere - notably
    // in workout/active.tsx, a headerShown:false fullScreenModal that has to
    // inset itself. Without it, insets could read 0 and jam content under the notch.
    <SafeAreaProvider>
      {/* Outermost of the three: the navigator it gates wraps every other screen. */}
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
  );
}
