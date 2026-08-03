import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { BorderRadius, Colors, Spacing } from '../constants/theme';
import { useAuth } from '../hooks/use-auth';

// Matches Button's 44pt minimum so the two buttons read as one stack.
const APPLE_BUTTON_HEIGHT = 44;

export default function LoginScreen() {
  const { signInWithApple, signInWithGoogle, signingInWith } = useAuth();
  // null while we ask - rendering the button optimistically would flash a
  // control that then disappears on Android and on iOS below 13.
  const [isAppleAvailable, setIsAppleAvailable] = useState<boolean | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => {
    let isMounted = true;
    AppleAuthentication.isAvailableAsync()
      .then(available => {
        if (isMounted) setIsAppleAvailable(available);
      })
      // Without this, a rejection leaves the flag at `null` forever and the
      // button silently never renders - indistinguishable from "unavailable",
      // but with no way to tell which happened.
      .catch(e => {
        console.error('Could not determine Apple Sign-In availability', e);
        if (isMounted) setIsAppleAvailable(false);
      });
    return () => {
      isMounted = false;
    };
  }, []);

  // The provider resolves null when the sheet is dismissed, so anything that
  // reaches here is a genuine failure worth showing. Navigation is not handled
  // here: the root layout redirects as soon as `user` lands.
  const handleSignIn = async (signIn: () => Promise<unknown>) => {
    // AppleAuthenticationButton has no `disabled` prop, so the guard lives here
    // rather than on the controls - otherwise it stays tappable while Google's
    // sheet is open.
    if (signingInWith) return;
    try {
      await signIn();
    } catch (e) {
      console.error('Sign-in failed', e);
      Alert.alert('Sign-in failed', 'Something went wrong. Please try again.');
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, Spacing.md) }]}>
      <View style={styles.content}>
        <Text style={styles.title}>Workout Tracker</Text>
        <Text style={styles.subtitle}>Save your training history</Text>
      </View>

      <View style={styles.actions}>
        {isAppleAvailable ? (
          // Required by App Store guidelines - the native button owns Apple's
          // wordmark, sizing and localisation, so it is never re-skinned.
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
            cornerRadius={BorderRadius.md}
            // Renders as a zero-size view without explicit dimensions.
            style={styles.appleButton}
            onPress={() => handleSignIn(signInWithApple)}
          />
        ) : null}

        <Button
          title="Continue with Google"
          icon="logo-google"
          variant="secondary"
          onPress={() => handleSignIn(signInWithGoogle)}
          isLoading={signingInWith === 'google'}
        />

        <Text style={styles.disclaimer}>
          Your workouts stay on this device. Signing in only saves who you are.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: Spacing.lg,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 34,
    fontWeight: 'bold',
    color: Colors.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 17,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
  actions: {
    gap: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  appleButton: {
    width: '100%',
    height: APPLE_BUTTON_HEIGHT,
  },
  disclaimer: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: Spacing.sm,
  },
});
