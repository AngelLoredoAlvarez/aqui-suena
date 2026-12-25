# Staging build for the mobile app

Staging is a release-mode build that talks to the deployed backend and the
deployed web assets. It never talks to localhost. `EXPO_PUBLIC_*` values are
inlined into the JS bundle at build time, so changing an endpoint requires
rebuilding the app. The local path builds Android on this machine; the EAS path
builds Android and iOS in the cloud.

| Purpose                                                   | Variable                        | Value                                                   |
| --------------------------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| Worker base for the shared API client and `/stream` proxy | `EXPO_PUBLIC_API_BASE_URL`      | `https://aqui-suena-api-staging.17labs.workers.dev`     |
| `/test-streams/*` fixtures used by the native player      | `EXPO_PUBLIC_STREAM_BASE_URL`   | `https://aqui-suena-staging.17labs.workers.dev`         |
| Supabase project URL for mobile auth                      | `EXPO_PUBLIC_SUPABASE_URL`      | from Infisical `staging` (local) or EAS `preview` (EAS) |
| Supabase publishable/anon key for mobile auth             | `EXPO_PUBLIC_SUPABASE_ANON_KEY` | from Infisical `staging` (local) or EAS `preview` (EAS) |

Two bases are required because a native app has no same-origin server. The test
fixtures live in `apps/web/public/test-streams` and are deployed to the
Cloudflare Workers static-assets Worker; the native player uses them directly.
The Worker base is the shared API contract and the `/stream` proxy the web
driver uses; the native bundle bakes it so the staging app matches that
contract, even though the current native driver plays the static-asset fixtures
directly.

The API and stream endpoints are defined once in `apps/mobile/eas.json` under
`build.staging.env`. Both build paths below read them from there, so the local
APK and the EAS builds cannot drift apart. The Supabase public variables are
client-safe and come from Infisical `staging` at build time; for a local release
build run it through Infisical (`pnpm exec infisical run --env=staging -- pnpm
build:mobile:staging`). For EAS cloud builds, the `staging` profile sets
`"environment": "preview"`, so EAS loads `EXPO_PUBLIC_SUPABASE_URL` and
`EXPO_PUBLIC_SUPABASE_ANON_KEY` from the EAS `preview` environment while keeping
the inline API and stream bases. Missing Supabase configuration leaves the app
bootable with unauthenticated auth routes. Native requests send no `Origin`
header, which the Worker allows.

## Social login (Google and Facebook)

Social login uses Supabase OAuth through Expo SDK 58-compatible modules:
`expo-auth-session` (`~58.0.21`), `expo-web-browser` (`~58.1.0`) and
`expo-crypto` (`~58.0.9`), with the `expo-web-browser` config plugin registered
in `app.json`. The Supabase client uses PKCE (`flowType: "pkce"`) and builds the
redirect URI with `makeRedirectUri({ scheme: "aqui-suena", path: "auth/callback" })`.

Manual Supabase Auth configuration (OAuth client IDs and secrets live in the
Supabase dashboard, never in this repository or in `EXPO_PUBLIC_*`):

- Enable Google and Facebook under Supabase Authentication > Providers and
  enter each provider's OAuth client ID and secret in the Supabase dashboard.
- Register `https://<project-ref>.supabase.co/auth/v1/callback` as an
  authorized redirect URI in the Google Cloud Console and the Meta/Facebook
  developer console.
- Add the app redirect URLs to the Supabase Auth redirect allow list:
  - `https://aqui-suena-staging.17labs.workers.dev/auth/callback` for staging
    web and `https://*-aqui-suena-staging.17labs.workers.dev/auth/callback` for
    its Workers Previews (and `http://localhost:3000/auth/callback` for local
    web).
  - `aqui-suena://auth/callback` for native staging builds.
  - `exp://**` or the exact `exp://<host>:<port>/--/auth/callback` URL printed
    by the Expo dev server for Expo Go development.
- Keep `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` from
  Infisical `staging` as listed in the table above; no other app variables are
  required for social login.
- Google is enabled in the staging Supabase project. The Facebook button stays
  temporarily disabled with the designed disabled style until the Facebook
  provider is configured.

Behavior by runtime:

- **Native builds** (local release APK and EAS): the browser session returns
  through `aqui-suena://auth/callback`. `apps/mobile/app/auth/callback.tsx`
  waits for the PKCE code exchange and replaces the route with `/` when the
  session is authenticated (or `/login` on failure or cold-start deep links).
  Use a native build for production-like staging verification.
- **Expo Go**: the client detects Expo Go through `expo-constants` and uses
  `exp://<host>:<port>/--/auth/callback`, which changes with the dev server
  host, so the Supabase allow list must include `exp://**` or the current exact
  URL. Do not force the `aqui-suena` scheme in Expo Go: the provider would
  redirect to an unhandled `aqui-suena://` URL. The same `/auth/callback` route
  resolves the session. Expo Go is for development; verify production-like
  redirects on a native build.
- Cancelling the browser session or denying provider consent returns to the
  app without a session and without an error alert; other failures show the
  existing generic auth alert. The app scheme `aqui-suena` is already declared
  in `app.json`; after changing the scheme or adding native OAuth modules run
  `expo prebuild --clean` before building a binary.

## Local release APK

Prerequisites:

- JDK 17.
- Android SDK with platform 36, exposed through `ANDROID_HOME` or
  `ANDROID_SDK_ROOT`.
- A device or emulator reachable through `adb` to install the result.

Build:

```bash
pnpm build:mobile:staging
```

The script regenerates `apps/mobile/android` with `expo prebuild --clean`
(the native project is CNG output and is not committed), builds the release
variant with Gradle, and copies the APK to:

```text
apps/mobile/dist/staging/aqui-suena-staging.apk
```

A clean build takes roughly 25 to 40 minutes depending on caches; later runs
reuse the Gradle caches.

Install on a connected device or emulator:

```bash
adb install -r apps/mobile/dist/staging/aqui-suena-staging.apk
```

Override an endpoint for a one-off build by passing the variable through:

```bash
EXPO_PUBLIC_STREAM_BASE_URL=https://staging.example.com pnpm build:mobile:staging
```

An `http://` override only works in a debug build; release builds block
cleartext traffic.

Inspect the resolved endpoints and the commands without building:

```bash
node scripts/build-mobile-staging.mjs --dry-run
```

Caveats:

- The release variant signs with the debug keystore, so this APK is for testing
  only and cannot be published. See `odd/tasks/android-native-build.md`.
- `targetSdk 36` blocks cleartext HTTP. Both endpoints must stay on HTTPS; a
  plain-HTTP override only works in a debug build.
- There is no over-the-air update. Every endpoint or JS change needs a new APK.
- The APK bundles only `arm64-v8a` (set by `reactNativeArchitectures` in
  `apps/mobile/plugins/with-arm64-only.js`), so it installs on physical Android
  devices but not on x86/x86_64 emulators. Emulator testing uses Expo Go.

## EAS Build (cloud)

`apps/mobile/eas.json` defines a `staging` profile: internal distribution, an
Android APK, remote versioning, an automatically incremented `versionCode`, and
the EAS `preview` environment for the public Supabase variables. The profile
keeps the API and stream bases inline under `build.staging.env`. The same
profile also builds an iOS `.ipa`; see [iOS build](#ios-build-eas) below.

Check that the EAS environment exposes both public Supabase variables before a
cloud build:

```bash
node scripts/eas.mjs env:list --environment preview
```

EAS CLI is not installed globally. `scripts/eas.mjs` runs it through `pnpm dlx`
with the two lifecycle scripts pnpm 12 blocks by default and pins the working
directory to `apps/mobile`, which is where EAS expects the app in this monorepo.

Persist the alias in your shell. This machine already has it in `~/.bashrc`:

```bash
alias eas='node "/path/to/aqui-suena/scripts/eas.mjs"'
```

Then, from any directory:

```bash
eas login
eas init
eas build --platform android --profile staging
eas build:run --platform android --latest
```

- `eas init` is the one-time project link. It writes `extra.eas.projectId` and
  `owner` into `app.json`; review and commit that edit. This repository already
  has both.
- The free plan has a monthly build quota. Check the current limits before
  relying on it for frequent builds.
- Install the latest build on a physical device with
  `eas build:run --platform android --latest`, or download the APK from the link
  EAS prints. The staging APK is arm64-v8a only, so it does not install on
  x86/x86_64 emulators.
- The local APK path is Android-only. The `staging` profile also builds iOS; see
  [iOS build](#ios-build-eas).

Without the alias, run the wrapper directly:

```bash
node scripts/eas.mjs build --platform android --profile staging
```

The raw command, if you prefer not to use the wrapper (run it from
`apps/mobile`):

```bash
pnpm dlx --allow-build=dtrace-provider --allow-build=protobufjs eas-cli@latest build --platform android --profile staging
```

## iOS build (EAS)

iOS builds run on EAS, so no local Xcode or macOS is needed to produce the
`.ipa`. The install target decides the prerequisites:

| Target                                  | Apple Developer Program | Where it runs                  |
| --------------------------------------- | ----------------------- | ------------------------------ |
| Physical iPhone (internal distribution) | Required (paid)         | EAS install link on the device |
| iOS Simulator                           | Not required            | macOS with Xcode only          |

### Bundle identifier

`app.json` sets `ios.bundleIdentifier` to `com.seventeenlabs.aquisuena`, matching
the Android package, so the first iOS build does not prompt for it. Treat the
identifier as permanent: changing it after the app is published means a new app
identity.

### Physical iPhone (internal distribution)

Prerequisites:

- A paid Apple Developer Program membership. Without it EAS cannot create the ad
  hoc provisioning profile for a device.
- An iPhone registered in the EAS project.

```bash
eas login
eas device:create
eas build --platform ios --profile staging
```

`eas device:create` prints a link; open it on the iPhone to register the device
before starting the build. The first build asks for the Apple ID and credentials
and offers to generate the distribution certificate and provisioning profile;
let EAS manage them. Those credentials are stored by EAS, never in this
repository.

The `staging` profile already sets `distribution: internal`, the staging
endpoints, remote versioning, `autoIncrement`, and the EAS `preview` environment
for the public Supabase variables, so EAS also manages the iOS `buildNumber`.
When the build finishes, EAS prints an install link; open it on the registered
iPhone. `eas build:run -p ios --latest` installs it too, but only on macOS.

### iOS Simulator

Simulator builds need no Apple account, but they can only run on macOS. Add a
profile to `eas.json`:

```json
"staging-simulator": {
  "extends": "staging",
  "ios": {
    "simulator": true
  }
}
```

Then build and run:

```bash
eas build --platform ios --profile staging-simulator
eas build:run -p ios --latest
```

On Linux there is no simulator to run the result on.

### Background audio

`expo-audio` enables background playback by default
(`enableBackgroundPlayback: true`), which adds the `audio` background mode to
the iOS `Info.plist`. The native driver also calls
`setAudioModeAsync({ shouldPlayInBackground: true })`, so playback continues
when the app leaves the foreground. Lock screen controls are optional on iOS.

### Permissions

`expo-image-picker` sets `NSPhotoLibraryUsageDescription` so the assistant can
attach images from the photo library. The camera and microphone permissions are
disabled (`cameraPermission: false` on the picker, `microphonePermission: false`
on `expo-audio`) because the app only reads photos and never records.

### iOS caveats

- The first iOS build is slower than later ones: EAS generates the native project
  and manages the Apple credentials.
- The free-plan quota applies to iOS builds too, and macOS workers can queue
  longer than the Android ones.
- This profile produces an internal `.ipa`, not a TestFlight build. TestFlight and
  the App Store need an App Store Connect app and a distribution profile;
  external TestFlight testers also go through review.
- Both platforms build together with `eas build --platform all --profile staging`;
  iOS still needs the Apple credentials above.

## Verification

After installing, open the app and press play. The station should reach the
playing state and switch between Test Pop, Test Jingle, and Test Night. If it
fails, check that the Worker `/health` responds and that the staging web
Worker's `/test-streams/aqui-suena-pop.m4a` URL returns `audio/mp4`. For social
login,
open `/login` or `/register` and tap "Continuar con Google" or "Continuar con
Facebook"; the provider flow should return to `/` with an authenticated session,
and cancelling the browser should return to the auth screen without an error
alert.
