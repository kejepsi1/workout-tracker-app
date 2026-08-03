import { ConfigContext, ExpoConfig } from 'expo/config';

/**
 * Dynamic layer over app.json.
 *
 * app.json stays the static base rather than being folded in here, because
 * `eas init` writes `extra.eas.projectId` into a static config - with a purely
 * dynamic config it can only print the id and ask you to add it by hand. This
 * file therefore spreads `...config` and must never rebuild `extra`.
 *
 * Everything that depends on the environment lives here, because app.json
 * cannot read `process.env`.
 */

const GOOGLE_CLIENT_ID_SUFFIX = '.apps.googleusercontent.com';

// Google's iOS OAuth client id, e.g. `123456-abcdef.apps.googleusercontent.com`.
// The same value configures the SDK at runtime (see hooks/use-auth.tsx) and
// derives the URL scheme iOS needs for the OAuth redirect.
const googleIosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;

/**
 * Turns a Google client id into the reversed URL scheme iOS registers.
 *
 * Validated rather than best-effort: a malformed id still produces a
 * plausible-looking scheme, so the build succeeds and the OAuth redirect dies
 * at sign-in with nothing pointing back here. Failing at config evaluation is
 * far cheaper to diagnose.
 */
const toReversedClientId = (clientId: string): string => {
  if (!clientId.endsWith(GOOGLE_CLIENT_ID_SUFFIX)) {
    throw new Error(
      `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID must be a full Google iOS client id ending in ` +
        `"${GOOGLE_CLIENT_ID_SUFFIX}", but got "${clientId}". Copy it verbatim from the ` +
        `Google Cloud console (or CLIENT_ID in GoogleService-Info.plist) - do not reverse it yourself.`
    );
  }
  return `com.googleusercontent.apps.${clientId.slice(0, -GOOGLE_CLIENT_ID_SUFFIX.length)}`;
};

export default ({ config }: ConfigContext): ExpoConfig => {
  const plugins: NonNullable<ExpoConfig['plugins']> = [...(config.plugins ?? [])];

  // Omitted entirely when unset. Registering the plugin with a placeholder is
  // what wrote literal angle brackets into Info.plist's URL scheme; leaving it
  // out keeps the build green and confines the failure to Google sign-in.
  if (googleIosClientId) {
    plugins.push([
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: toReversedClientId(googleIosClientId) },
    ]);
  }

  return {
    ...config,
    // ConfigContext types these as optional; app.json always supplies them.
    name: config.name ?? 'Workout Tracker',
    slug: config.slug ?? 'workout-tracker',
    plugins,
  };
};
