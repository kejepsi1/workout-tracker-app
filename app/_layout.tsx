import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import { Colors } from "../constants/theme";
import { SettingsProvider } from "../hooks/use-settings";
import { WorkoutProvider } from "../hooks/use-workout";

export default function RootLayout() {
  return (
    // Explicit provider so useSafeAreaInsets() is reliable everywhere - notably
    // in workout/active.tsx, a headerShown:false fullScreenModal that has to
    // inset itself. Without it, insets could read 0 and jam content under the notch.
    <SafeAreaProvider>
      <SettingsProvider>
        <WorkoutProvider>
          <ThemeProvider value={DarkTheme}>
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
              <Stack.Screen name="index" options={{ title: "Fitness" }} />
              <Stack.Screen name="workout/active" options={{ presentation: 'fullScreenModal', headerShown: false }} />
              <Stack.Screen name="workout/select" options={{ presentation: 'modal', title: 'Add Exercise' }} />
              <Stack.Screen name="plans/create" options={{ presentation: 'modal', title: 'New Plan' }} />
            </Stack>
            <StatusBar style="light" />
          </ThemeProvider>
        </WorkoutProvider>
      </SettingsProvider>
    </SafeAreaProvider>
  );
}