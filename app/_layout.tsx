import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ThemeProvider, DarkTheme } from "@react-navigation/native";
import { Colors } from "../constants/theme";
import { SettingsProvider } from "../hooks/use-settings";
import { WorkoutProvider } from "../hooks/use-workout";

export default function RootLayout() {
  return (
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
  );
}