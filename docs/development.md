# Development

How to set up, run and release BH Cycling. It's an Expo (SDK 57) app with [Expo Router](https://docs.expo.dev/router/introduction/), a [development client](https://docs.expo.dev/develop/development-builds/introduction/), and React Native Firebase. This is not a plain Expo Go project: native modules require a **Dev client** on a simulator or device.

## Prerequisites

- **Node.js** (current LTS recommended) and npm
- **iOS:** Xcode and Command Line Tools (for the simulator and `expo run:ios`)
- **Android:** Android Studio, SDK, and an emulator or USB device (for `expo run:android`). Export `ANDROID_HOME=$HOME/Library/Android/sdk` in `~/.zshenv`, not `~/.zprofile`: editor and T3 terminals don't start login shells, and without it Gradle fails with "SDK location not found"
- Optional: [EAS CLI](https://docs.expo.dev/build-reference/eas-cli/) (`npm i -g eas-cli`) if you pull environment config from EAS

## Install dependencies

```bash
npm install
```

## Environment and Firebase

`APP_ENV` (`staging`, `production` or `dev`) selects the bundle ID, name, icon and Firebase files. It defaults to **`staging`** if unset.

To sync secrets from EAS into `.env.local` (requires `eas login` and access to the Expo project):

```bash
npm run env:staging
# or
npm run env:production
```

At build time, `app.config.ts` can copy Firebase config from paths in those env vars into `firebase/`. If you already have the plist and `google-services` files under `firebase/`, you can develop without running the env scripts.

## Run the app for development

**1. Start the Metro bundler** (keep this terminal open). Same as `npx expo start`; use the Dev Tools UI to clear cache and open logs.

```bash
npm start
```

**2. Build and run the Dev client** (first run compiles native code; later runs are faster). Use a second terminal while Metro is running, or press `i` / `a` in the Expo CLI once a dev client is already installed.

- iOS Simulator: `npm run ios`
- Android emulator or device: `npm run android`

`expo run:*` reuses an existing `ios/` or `android/` folder, which keeps the bundle ID, name and icon of the `APP_ENV` it was generated for. To run another variant, regenerate it first, for example the Dev build:

```bash
APP_ENV=dev npx expo prebuild --clean --platform ios
APP_ENV=dev npx expo run:ios
```

After the dev client is installed on the simulator or emulator, you usually only need `npm start` and launch the app; it connects to Metro.

Expo Go does **not** include this app’s native Firebase stack. Use the dev client from `expo run:ios` / `expo run:android` (or a Dev client build from EAS: `eas build --profile dev-client`).

## Other scripts

| Script                                              | Purpose                                                                       |
| --------------------------------------------------- | ----------------------------------------------------------------------------- |
| `npm run lint`                                      | ESLint over the app, then over `functions/`; any warning fails it, also in CI |
| `npm run fingerprint -- [ref]`                      | Native fingerprint per platform; with a ref, what changed since it            |
| `npm run eas:log -- ios\|android\|<build-id>`       | Latest (or given) EAS build: phases, then the failing phase's log             |
| `npm run ios:prebuild` / `npm run android:prebuild` | Regenerate native projects (`expo prebuild --clean`)                          |
| `npm run e2e:ios` / `npm run e2e:android`           | Run the e2e suite on the dedicated simulator or emulator (`docs/e2e.md`)      |
| `npm run reset-project`                             | Moves starter `app` code to `app-example` and gives a blank `app` directory   |

## npm overrides

`overrides` in `package.json` force a fixed version of a transitive package when its parent's range blocks the fix. JSON has no comments, so each override is explained here. Scope a new override to the parent or the version that needs it. Don't run a plain `npm audit fix` in the app, because it also moves Expo, its native modules and MapLibre.

| Override                                                   | Why it exists                                                                                                                                                                                                                          | Remove it when                                                                                        |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `@expo/cli` → `zod` `^4.6.6`                               | `@expo/cli` 57.0.27 asks for zod 3, and every zod 3 release is in an advisory. It uses zod only for dev tools plugin schemas, which work on zod 4. `@expo/cli` 57.0.33 drops zod, but it pulls a newer native `expo-constants`.        | The Expo SDK 58 upgrade (#680) brings an `@expo/cli` without zod 3.                                   |
| `glob@13` → `^15.0.14`                                     | Every glob release below 15.0.14 is in an advisory. The Expo 57 tools ask for glob 13: `@expo/cli`, `@expo/config`, `@expo/fingerprint`, `@expo/metro-config` and `expo-updates`. The rule matches only glob 13, so Jest keeps glob 7. | `npm ls glob` shows no package that asks for glob 13.                                                 |
| `@expo/config-plugins` → `glob@14` `^15.0.14`              | `@expo/config-plugins` 57.0.13 asks for glob 14, and every glob 14 release is in an advisory.                                                                                                                                          | `@expo/config-plugins` asks for glob 15.0.14 or later.                                                |
| `@expo/fingerprint` → `minimatch@10` `^11.0.8`             | `@expo/fingerprint` 0.20 asks for minimatch 10, and every minimatch 10 release is in an advisory.                                                                                                                                      | `@expo/fingerprint` asks for minimatch 11.                                                            |
| `@firebase/firestore` → `@grpc/grpc-js` `^1.14.5`          | `@react-native-firebase/app` pins `firebase` 12.10.0, whose Firestore asks for grpc-js `~1.9.0`. grpc-js runs only in the Node build of Firestore, never in the app.                                                                   | React Native Firebase moves to a `firebase` release whose Firestore asks for grpc-js 1.14.5 or later. |
| `react-native-svg` → `css-select` `^7.0.0`                 | css-select 5 asks for css-what 6 and domutils 3, and neither major has a fixed release. css-select 7 uses the fixed css-what 8 and domutils 4. Only `react-native-svg/css` loads css-select, and the app doesn't import it.            | `react-native-svg` asks for css-select 7 or later.                                                    |
| `gaxios`, `google-gax`, `teeny-request` → `uuid` `^11.1.1` | These Google Cloud packages under the dev dependency `firebase-admin` ask for uuid 9, which has a buffer bounds bug. Only the e2e scripts load them, never the app. Keep uuid on 11, because later majors ship only ES modules.        | All three accept uuid 11.1.1 or later, or drop uuid.                                                  |

The two `decode-uri-component` alerts stay open on purpose. Its fixed release is ESM only, and `query-string` 7, which `expo-router` 57 uses to parse link parameters, loads it with `require`. They close with the Expo SDK 58 upgrade (#680). That upgrade should also check which overrides can go.

## Cloud Functions (`functions/`)

A separate TypeScript project deployed independently from the app. It has its own `package.json`, dependencies, ESLint config (`functions/eslint.config.js`) and test suite. Root `npm run lint` runs its lint too, and CI and the pre-commit hook type-check it.

```bash
cd functions
npm install
npm run lint    # ESLint, any warning fails it
npx tsc --noEmit  # type-check src/ and test-utils/
npm run build   # compile src/ to lib/, without tests (tsconfig.build.json)
npm test        # run the Jest suite
```

Two Firebase projects are registered as aliases in the root `.firebaserc`: `staging` (`bh-cycling-staging`) and `production` (`bh-cycling-production`). Select one before deploying or working with the emulator:

```bash
npx firebase use staging       # or: npx firebase use production
npx firebase deploy --only functions
npx firebase deploy --only firestore:rules
npx firebase deploy --only storage
```

`firebase.json` (repo root) points at `functions/` as the functions source, `firestore.rules` (repo root) as the Firestore rules file and `storage.rules` (repo root) as the Cloud Storage rules file. Both rules files default to deny-all; update them per-feature as Firestore or Storage-backed features are added.

### Garmin Connect app icon

The Garmin Connect app icon isn't in this repository. The app downloads it from `brand/garmin-connect-app-icon.png` in each project's default Cloud Storage bucket, and the Storage rules let any signed-in athlete with a verified email read it. The owner uploads it by hand as a PNG of at least 112 × 112 px. Upload it and deploy the Storage rules before the app reaches that project's users. Until then, the app shows the name with an empty space for the icon and reports each failed download to Sentry.

The app keeps the downloaded file, so an icon that changes needs a new file name, in `lib/garminConnectAppIcon.ts` and in `storage.rules`.

### npm overrides in functions

The `overrides` block in `functions/package.json` forces a fixed version where a parent package still asks for a vulnerable one. JSON has no comments, so this table records why each rule exists. Each rule sits under the parent that needs it, so other copies of the package keep their own version.

| Rule                                                                            | Why it exists                                                                                                                                                                                                            | Remove it when                                       |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------- |
| `glob@10` to `^15.0.14`, under `@jest/reporters`, `jest-config`, `jest-runtime` | jest 30.4 asks for glob 10. glob 10 needs minimatch 9, and minimatch has no fixed 9.x release. Every glob release below 15.0.14 is in an advisory. The `@10` key keeps the rule off the glob 7 that `test-exclude` uses. | jest asks for glob 15 or later.                      |
| `uuid` to `^11.1.1`, under `google-gax`, `gaxios`, `teeny-request`              | These Google Cloud packages under `firebase-admin` ask for uuid 9, which has a buffer bounds bug. 11.1.1 is the first fixed release.                                                                                     | All three accept uuid 11.1.1 or later, or drop uuid. |

When you change these rules:

- Keep `uuid` on 11. uuid 12 and later ship only ES modules, and all three parents load uuid with `require`.
- Don't fix minimatch with a rule under glob 13 or later. Those glob releases bundle their own copy of minimatch, so the rule changes the lockfile but not the code that runs.

### Public website

`website/` holds the public website: the privacy policy and terms the app links to (`constants/legal.ts`). It is plain HTML, in Polish (binding) and English, served by the Firebase Hosting site `bh-cycling` in the production project at `https://bh-cycling.web.app` (ADR 0024). Staging has no website. Deploy it by hand:

```bash
npx firebase deploy --only hosting -P production
```

Preview it locally with `npx firebase serve --only hosting -P production`. When the privacy policy changes what BH Cycling does with health data, bump `HEALTH_DATA_CONSENT_VERSION` in the same PR.

### Intervals.icu OAuth secrets

`exchangeIntervalsToken` reads `INTERVALS_CLIENT_ID` and `INTERVALS_CLIENT_SECRET` from Firebase Secret Manager — set independently per project so each environment only ever talks to its own Intervals.icu OAuth app registration:

```bash
npx firebase use staging
npx firebase functions:secrets:set INTERVALS_CLIENT_ID
npx firebase functions:secrets:set INTERVALS_CLIENT_SECRET
# repeat with: npx firebase use production
```

The app side needs the matching public client ID to build the authorization request: set `EXPO_PUBLIC_INTERVALS_CLIENT_ID` in `.env.local` for local development, and as an EAS environment variable for the `development`, `preview`, and `production` environments (`eas env:create --name EXPO_PUBLIC_INTERVALS_CLIENT_ID --environment <env>` — this hasn't been run yet and needs an authenticated `eas login`).

### Intervals.icu OAuth redirect

Intervals.icu sends the athlete back to `https://bh-cycling.web.app/oauth/intervals` (production), `/oauth/intervals/staging` or `/oauth/intervals/dev`. The website proves which apps may take these addresses ([ADR 0029](adr/0029-oauth-returns-through-a-verified-https-address.md)):

- `website/.well-known/apple-app-site-association` lists `<Apple Team ID>.<bundle ID>` for each app.
- `website/.well-known/assetlinks.json` lists the SHA-256 fingerprint of each certificate that signs an Android app. An app from Google Play is signed by Play's own keys, a classic and a hybrid one, and both fingerprints go in (Play Console → Protected with Play → Play app signing → App signing key, not the upload key), and a Dev build by the keystore in EAS (`eas credentials -p android`). The production app has no entry until its first bundle is in Play Console, which creates its key. Add the entry and deploy the website before the first production release; it needs no new build.

To move from the custom scheme, in this order:

1. Register the addresses in both Intervals.icu OAuth apps, staging and production, next to `blackhorsecyclingapp://oauth/intervals`.
2. Put the real Team ID and fingerprints in both files, then deploy the website.
3. Run `eas credentials -p ios` or one interactive `eas build` per profile, so the provisioning profiles get the Associated Domains capability. Then ship the app build and check that connecting works on both platforms.
4. Remove `blackhorsecyclingapp://oauth/intervals` from both Intervals.icu apps. Builds older than step 3 can't connect after this.

On Android, `adb shell pm get-app-links <package>` shows whether the address is `verified`.

## Releasing

Before cutting `rc/X.Y.Z`, build the e2e app and run the e2e suite on both platforms: `npm run e2e:build:ios`, `npm run e2e:ios`, `npm run e2e:build:android` and `npm run e2e:android`. Nothing runs it automatically. To run it on Expo Simulators instead of the local devices, use `npm run e2e:cloud:ios` and `npm run e2e:cloud:android`. See `docs/e2e.md`.

CI and releases run on GitHub Actions. The repo is public, so standard runners cost nothing. Nothing runs on EAS Workflows. Pull requests run `.github/workflows/ci.yml`, one `Checks` job that runs `npm ci` for the app and for `functions/`, then lints, type-checks and tests both. A new push to a PR cancels its older CI and Fingerprint runs. `.github/workflows/release.yml` runs on pushes to `main`, `rc/*` and `hotfix/*` and on `v*` tags. It calls `ci.yml`, then runs `scripts/release.sh` for iOS and Android, so CI on `main` runs inside the release. The ref decides what ships.

| Ref                                      | Result                                                                                                                                                                |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Push to `main`                           | OTA update to the Dev build if one matches its native fingerprint, otherwise a new Dev build. Skipped with a warning once 80% of the month's EAS build credit is used |
| Push to `rc/X.Y.Z`                       | Staging build of `X.Y.Z` if no build matches its native fingerprint, otherwise an OTA update to staging. Fails unless `app.config.ts` says `X.Y.Z`                    |
| Tag `vX.Y.Z` on `rc/X.Y.Z`               | Production build, submitted to App Store Connect and as a Google Play draft. Release it by hand in each store                                                         |
| Push to `hotfix/vX.Y.Z`                  | OTA update to the matching staging build. Fails if native code changed                                                                                                |
| Tag `vX.Y.Z-hotfix-N` on `hotfix/vX.Y.Z` | Production OTA update published at 0%. Raise it to 100% on expo.dev to accept it                                                                                      |

Every build profile in `eas.json` pins its iOS image (`ios.image`) to an EAS image with Xcode 27, because App Store Connect requires the iOS 27 SDK from April 2027. The `auto` and `sdk-57` aliases still use Xcode 26. When you upgrade Xcode or the Expo SDK, move the pin to the newer image on the [EAS image list](https://docs.expo.dev/build-reference/infrastructure/#ios-server-images).

New staging builds go to TestFlight and to the Google Play internal testing track. Android submits use the Google Play service account key in EAS credentials, which is assigned to the staging package only. Before the first `vX.Y.Z` tag, assign it to the production package (`eas credentials -p android`, `production` profile) and give the production submit profile its own `ascAppId`.

The release script pulls the Firebase files from EAS, so their variables must have `Sensitive` visibility. `Secret` values cannot be read outside EAS servers.

`version` in `app.config.ts` on `main` is the next release. The Dev build carries it. Cut `rc/X.Y.Z` from `main` at that version, so staging gets the version Dev already had, then bump `main` to the next version. The bump changes the native fingerprint, so it starts a new Dev build.

`hotfix/vX.Y.Z` branches start from the `vX.Y.Z` tag. Merge `rc/` and `hotfix/` branches back to `main` by PR after tagging. Only one rollout can be active, so accept or revert a hotfix before tagging the next one.

Runs and logs are in the repo's Actions tab, and the builds and updates they start are on expo.dev. The release jobs work like this:

- The workflow passes the ref to `release.sh` as `REF_TYPE` and `REF_NAME`.
- `eas` runs with the token in the GitHub secret `EXPO_TOKEN`. Only the `release.sh` step gets it, so `npm ci` and the setup actions never see it.
- The job runs in the GitHub environment `release`. Keep `EXPO_TOKEN` and `SENTRY_AUTH_TOKEN` there, not as repo secrets, and limit the environment to `main`, `rc/*`, `hotfix/*` and `v*` tags.
- The actions in `release.yml` are pinned to commits and `eas-cli` to a version. Raise the pins by hand.
- `release.sh` pulls the `production` EAS environment for tags and `development` for branches.
- For tags, `release.sh` fetches the `rc/` or `hotfix/` branch before checking that the tag is on it. It unshallows a shallow checkout first.
- A running release is never canceled. A newer push to the same ref waits for it on that platform, and replaces an older push that is still waiting.
- Builds start with `--no-wait`, so a failed store build still leaves the run green. Check new builds on expo.dev.
- After each OTA update, `release.sh` uploads the update's source maps to Sentry. See [Sentry source maps](#sentry-source-maps).

## Sentry source maps

Sentry shows readable JavaScript stack traces only for code whose source maps it has ([ADR 0017](adr/0017-error-tracking-uses-sentry.md)). Each build and each OTA update uploads its own.

- **EAS builds:** the `@sentry/react-native/expo` config plugin uploads the source maps during the build. It reads the org and project from `SENTRY_ORGANIZATION_SLUG` and `SENTRY_PROJECT_SLUG` in `app.config.ts`, and the token from the EAS env variable `SENTRY_AUTH_TOKEN`. If the upload fails, the build fails.
- **OTA updates:** after `eas update`, `release.sh` runs `npx --package=@sentry/react-native sentry-expo-upload-sourcemaps dist` with the GitHub secret `SENTRY_AUTH_TOKEN`. This covers dev, staging, hotfix and production updates. If the upload fails, the run prints a warning and the release goes on.
- **e2e builds:** the `e2e` profile and `scripts/e2e-build.sh` set `SENTRY_DISABLE_AUTO_UPLOAD=true`, so they build without a token.

### Set the slugs and the token

Do these steps once, before the first store build with Sentry. Until you do them, every EAS build fails on the upload, and every OTA run warns.

1. Copy the org slug and the project slug from the Sentry project's settings into `SENTRY_ORGANIZATION_SLUG` and `SENTRY_PROJECT_SLUG` in `app.config.ts`. The slugs aren't secret. They are literals because plugin options are part of the native fingerprint: a change to either slug needs a new store build.
2. Create a Sentry auth token with release and source map upload scope.
3. Store the token as a Secret in the EAS `development` and `production` environments. The command asks for the value:

   ```bash
   eas env:set --name SENTRY_AUTH_TOKEN --environment development --environment production --visibility secret
   ```

4. Store the same token as the secret `SENTRY_AUTH_TOKEN` of the GitHub environment `release`, because `eas env:pull` skips Secret variables:

   ```bash
   gh secret set SENTRY_AUTH_TOKEN --env release
   ```

A build from the `preview` profile uses the `preview` EAS environment. Add the token there too before you build that profile, or the build fails.

## Dev build

The **Dev build** is a standalone release-mode app that tracks `main`. It installs next to the staging app as "BH Cycling (Dev)" (`com.wojtas.blackhorsecyclingapp.dev`, a staging icon with a DEV ribbon), uses the staging backend, and shows the version from `app.config.ts` with `(dev)` in Settings, such as `0.0.2 (dev)`. Its EAS build profile, update channel and `APP_ENV` are all `dev`. It's installed through EAS internal distribution: an ad hoc build on iOS and an APK on Android.

The **Dev client** is the Metro-loading `expo-dev-client` build, built with `eas build --profile dev-client`. It keeps the staging bundle ID.

### One-time setup

Run these once, from the repo root, with `eas login` and `npx firebase login` done.

1. Create the Dev apps in the staging Firebase project and download their config files:

   ```bash
   npx firebase apps:create IOS "BH Cycling (Dev)" --bundle-id com.wojtas.blackhorsecyclingapp.dev --project bh-cycling-staging
   npx firebase apps:create ANDROID "BH Cycling (Dev)" --package-name com.wojtas.blackhorsecyclingapp.dev --project bh-cycling-staging
   npx firebase apps:sdkconfig IOS <ios-app-id> --project bh-cycling-staging --out firebase/GoogleService-Info.dev.plist
   npx firebase apps:sdkconfig ANDROID <android-app-id> --project bh-cycling-staging --out firebase/google-services.dev.json
   ```

   `apps:create` prints each app ID.

2. Store both files as `Sensitive` file variables in the EAS `development` environment, so the release script can pull them:

   ```bash
   eas env:create --environment development --name GOOGLE_SERVICE_INFO_DEV_PLIST --type file --visibility sensitive --value ./firebase/GoogleService-Info.dev.plist
   eas env:create --environment development --name GOOGLE_SERVICES_DEV_JSON --type file --visibility sensitive --value ./firebase/google-services.dev.json
   ```

3. Register your iPhone for ad hoc builds with `eas device:create`, and install the profile it gives you.

4. Run the first Dev build per platform interactively. If you've run a local Android build, run `rm -rf node_modules && npm ci` first: its `android/build` folders inside `node_modules` change the local fingerprint, and EAS fails the build with a runtime version mismatch. It creates the Apple App ID, the ad hoc provisioning profile and the Android keystore:

   ```bash
   eas build --profile dev --platform ios
   eas build --profile dev --platform android
   ```

5. Add the Dev keystore's SHA-1 to the Firebase Dev Android app, or Google Sign-In fails on Android. Read the SHA-1 from `eas credentials --platform android` (pick the `dev` profile), then:

   ```bash
   npx firebase apps:android:sha:create <android-app-id> <sha1> --project bh-cycling-staging
   npx firebase apps:sdkconfig ANDROID <android-app-id> --project bh-cycling-staging --out firebase/google-services.dev.json
   ```

   If the re-downloaded file differs from the one in EAS, update the variable and rebuild Android:

   ```bash
   eas env:update --variable-environment development --variable-name GOOGLE_SERVICES_DEV_JSON --value ./firebase/google-services.dev.json
   eas build --profile dev --platform android
   ```

6. Install each build from its EAS build page.

### New phone or lost install

CI starts a Dev build only when native code changes, so rebuild by hand:

- **New iPhone:** `eas device:create`, then `eas build --profile dev --platform ios`. To skip the build queue, re-sign the latest build with `eas build:resign --platform ios --source-profile dev --target-profile dev` instead.
- **Lost install:** reinstall from the latest build's EAS page, or run `eas build --profile dev --platform <ios|android>`.

## Dependabot security updates

`.github/dependabot.yml` groups security fixes into one PR for the app and one for `functions/`. Routine version updates are off, because the Expo SDK sets most of the app's versions. Security PRs open only while "Dependabot security updates" is on in the repo settings.

Before you merge a Dependabot PR:

- Add the `type:`, `ships:` and `area:` labels (see [PR labels](agents/pr-labels.md)).
- Add the Summary, Evidence and Merge Danger headings to the description. The `PR rules` check fails without them.
- For an app PR, check that no Expo or native package moved: `npm run fingerprint -- origin/main`.

Dependabot ignores `decode-uri-component`, because its only fix moves `expo-router` to 58 while the rest of the app stays on Expo SDK 57. Its two alerts stay open. Remove the `ignore` rule with the Expo SDK 58 upgrade (#680).

Dependabot can't fix a package when its parent's version range blocks the fixed version. The alert then stays open, and you add an npm override by hand.

## Learn more

- [Expo documentation](https://docs.expo.dev/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
