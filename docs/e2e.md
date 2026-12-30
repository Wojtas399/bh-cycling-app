# End-to-end tests

The e2e suite uses the app the way an athlete does. It drives the staging Release build on a dedicated iOS simulator and a dedicated Android emulator with [tester-army/e2e](https://github.com/tester-army/e2e), against real staging Firebase and a dedicated Intervals.icu test athlete. ADR 0011 says why it's built this way.

It covers six flows:

1. Sign in, see "Dziś i jutro" on Home, and open today's Workout in Workout Details.
2. Move the Calendar to next month with "Następny" and back with "Dziś".
3. Sign out from Ustawienia, and stay signed out after a relaunch.
4. Open tomorrow's A Race from Home's next-race card, close it, and open it again from "Dziś i jutro".
5. Open tomorrow's day sheet in the Calendar, and tap its A Race to swap the day sheet for the Race Detail Sheet.
6. Open today's ride from "Dziś i jutro" in Activity Details, see its profile card in watts with its time-in-zone rows, scrub the card for the readout, and hide it with "✕ Ukryj".

Run it on both platforms before cutting `rc/X.Y.Z`. Nothing runs it automatically. You can also run it from your machine on Expo Simulators. See [Run on Expo Simulators](#run-on-expo-simulators).

## One-time setup

### Tools

- Node 24.8 or newer, and `npm ci` in the repo. In a worktree, run `npm run worktree:setup` instead: it also installs `functions/` and links `.env.local` and `firebase/` from the main checkout.
- Xcode with the iOS 27 simulator runtime.
- Android Studio with the Android SDK, and `ANDROID_HOME` exported in your shell (`export ANDROID_HOME=$HOME/Library/Android/sdk`). The e2e scripts fall back to that path when it isn't set.
- Claude Code, signed in with `claude`. Agent steps run on it through `@e2e-dev/acp`, so the suite needs no API key. A run with only locator steps never calls it.

`npx e2e doctor` checks the setup and says what's missing.

### The dedicated devices

The suite runs on its own simulator and emulator, never on the ones you develop on. The dev client has the same bundle id as the staging build, so sharing a device would swap one app for the other.

Create the simulator:

```sh
xcrun simctl create "BH e2e iPhone" "iPhone 17 Pro" com.apple.CoreSimulator.SimRuntime.iOS-27-0
```

Then turn off password AutoFill on it: boot it, open Settings → General → AutoFill & Passwords, and switch off AutoFill Passwords and Passkeys. Otherwise iOS may offer to save the password after sign-in in a sheet over the app. The sheet can arrive after Home shows and cover the next screen a test reads. Closing it can also leave the e2e engine without screen coordinates for the next tap (`ENGINE_FAILURE: … has no established screen-coordinate origin`).

Create the emulator. It needs the Android 37.2 Google Play system image, which `sdkmanager` installs:

```sh
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "system-images;android-37.2;google_apis_playstore_ps16k;arm64-v8a"
$ANDROID_HOME/cmdline-tools/latest/bin/avdmanager create avd -n BH_e2e_Pixel -k "system-images;android-37.2;google_apis_playstore_ps16k;arm64-v8a" -d pixel_10_pro
```

Then turn off the autofill service on it: boot it and run `adb shell settings put secure autofill_service null`. Otherwise Google Password Manager offers to save the password after sign-in in a sheet over the app ("Save password to Google Password Manager"), and every test that reads the screen after it fails with `expect.toBeVisible failed`. The setting survives a reboot, but not a wipe of the emulator's data. `adb shell settings get secure autofill_service` prints `null` when it's off.

Other names work too. Set `E2E_IOS_DEVICE` or `E2E_ANDROID_DEVICE` to use them.

### Environment variables

`e2e.config.ts` loads `.env.local`, which is gitignored. Put the six required variables in it. The two device names are optional.

| Variable                         | Holds                                                   | Read by                                                               | Default              |
| -------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------- | -------------------- |
| `E2E_USER_EMAIL`                 | The test user's staging email                           | The sign-in helper                                                    | None, required       |
| `E2E_USER_PASSWORD`              | The test user's staging password                        | The sign-in helper                                                    | None, required       |
| `E2E_UNVERIFIED_USER_EMAIL`      | The unverified user's staging email                     | The verify-email test                                                 | None, required       |
| `E2E_UNVERIFIED_USER_PASSWORD`   | The unverified user's staging password                  | The verify-email test                                                 | None, required       |
| `E2E_INTERVALS_API_KEY`          | The test athlete's Intervals.icu API key                | The seed and check data                                               | None, required       |
| `E2E_INTERVALS_ATHLETE_ID`       | The test athlete's Intervals.icu id                     | The seed and check data                                               | None, required       |
| `GOOGLE_APPLICATION_CREDENTIALS` | Path to the staging admin credentials, outside the repo | The seed's Garmin part, and the Garmin tests to decide whether to run | None, Garmin skipped |
| `E2E_IOS_DEVICE`                 | The simulator's name                                    | The `ios` target and its build                                        | `BH e2e iPhone`      |
| `E2E_ANDROID_DEVICE`             | The AVD's name                                          | The `android` target and its build                                    | `BH_e2e_Pixel`       |
| `E2E_IOS_BUILD_ID`               | An `e2e`-profile EAS build's id                         | The `ios` target                                                      | None, local          |
| `E2E_ANDROID_BUILD_ID`           | An `e2e`-profile EAS build's id                         | The `android` target                                                  | None, local          |

The build script doesn't load `.env.local`. If you rename a device, also export its variable in your shell before you build.

With a build id set, that target runs on Expo Simulators instead of the local device: an `iPhone 17 Pro` or a `pixel_9` that installs the build. `E2E_*_DEVICE` doesn't apply there. Leave both build ids out of `.env.local`, so `npm run e2e:ios|android` stays local. `npm run e2e:cloud:ios|android` sets them.

When a required variable is missing, the seed stops before it calls Intervals.icu and names the missing variables. Without `GOOGLE_APPLICATION_CREDENTIALS`, the seed skips its Garmin part and says so, and the Garmin tests in `e2e/tests/garmin-connection.e2e.ts` skip, so the rest of the suite still runs. The variable may also be set in your shell. The seed reads `project_id` from the credentials and stops before it changes anything when they, `GOOGLE_CLOUD_PROJECT` or `GCLOUD_PROJECT` name a project other than the `staging` one in `.firebaserc`. The cache leak check stops the same way when an email, password or the key is missing. A plain `npx e2e run` without either user's email or password stops before any test with `CONFIG_LOAD_FAILED`.

e2e reads `E2E_TELEMETRY_DISABLED` when the CLI starts, before it loads the config, so the config can't turn telemetry off. `npm run e2e:ios` and `npm run e2e:android` set it. Before you run `npx e2e` directly, run `npx e2e telemetry disable` once, which saves the choice on your Mac.

The test user is a verified staging email/password account, connected once from the staging app to the test athlete, which has no Strava link. Tests never go through the Intervals.icu OAuth flow. Connecting the athlete to the app again from anywhere replaces its token, so don't connect it from another account. If that happens, connect it again from the test user.

The test user has also given the current version of Health Data Consent, from the staging app, so the "Dane o zdrowiu" switch in Ustawienia starts on and Activity Details shows the heart rate of E2E Ride. On the Intervals.icu page it ticked UPDATE for Wellness, so the Weight test can save a Weight. The seed can't set either, and the withdraw test only taps Anuluj, so the consent stays. A new consent version turns the switch off for the test user too. If the switch is off, or the Weight sheet asks to authorize again, turn the switch on from the test user in the staging app and agree on the Intervals.icu page with UPDATE ticked for Wellness.

The test user's Weight starts off, as every athlete's does. Each Weight test turns "Waga" on under Funkcje in Ustawienia and off again before it ends. A run that fails in between leaves it on until the next Weight test turns it off.

The test user's Wellness starts on, as every athlete's does. The Wellness test turns "Wellness" on under Funkcje in Ustawienia before it opens Home, then off and on again before it ends. A run that fails in between leaves it off until the next Wellness test, or the Garmin Wellness test, turns it on. The Garmin Wellness test only turns it on.

The unverified user is a second staging email/password account whose email is never verified, so it always lands on verify-email. Create it by signing up in the staging app, and never tap the link in the verification email. The verify-email test signs in as it, which sends it a verification email on every run. It needs no Intervals.icu connection.

## Build and install

```sh
npm run e2e:build:ios
npm run e2e:build:android
```

Each runs `scripts/e2e-build.sh`. It sets `APP_ENV=staging`, sets `EXPO_PUBLIC_SENTRY_DSN=off` so the build reports nothing to Sentry, skips the Sentry source-map upload (`SENTRY_DISABLE_AUTO_UPLOAD=true`), runs a clean `expo prebuild` for the platform, then builds the Release variant with the JS bundled in and installs it on the dedicated device. On Android, boot the emulator first (`$ANDROID_HOME/emulator/emulator -avd BH_e2e_Pixel`), because the install can fail while the emulator is still cold-booting.

The JS is bundled into the build, so the suite tests the code you last built. Rebuild after you pull or change app code. Test files, `e2e/support/`, docs and other files outside the bundle need no rebuild. The build holds the platform's device lock while it runs (see [Share the devices between worktrees](#share-the-devices-between-worktrees)). It deletes the stamp of the installed build before it starts, because it may replace the app and then fail or be stopped. On success it writes a stamp of the app code it built, and the worktree it built from, to `build-stamp-<platform>.json` in the shared e2e folder.

## Run

```sh
npm run e2e:ios
npm run e2e:android
```

Both scripts go through `scripts/e2e-run.sh`. It holds the platform's device lock, so a second run, a build or another worktree's device check on the same platform stops it at once instead of fighting over the device and the test account. On Android it then checks that the emulator's clock matches the Mac's. Next it runs the build check (`npm run e2e:check-build -- ios|android`), the cache leak check (`npm run e2e:check-cache`), the seed (`npm run e2e:seed`) and the suite. The build check passes only when the build installed last on the device has the same app code as this worktree, whichever worktree built it, so the suite never tests an old bundle or another branch's. Arguments after `--` go to `e2e run`, so run one file, or the tests whose title matches a pattern, the same way:

```sh
npm run e2e:ios -- e2e/tests/sign-in.e2e.ts
npm run e2e:android -- --grep "sign in"
```

A plain `npx e2e run` skips the lock and all the checks. Don't use it.

`--debug` adds phase timings and a table of agent steps with their model calls.

The seed brings the test athlete to a known state. First it writes back the Wellness values a device check changed, from the journal described in [Check data](#check-data). It deletes every event and every Activity whose `external_id` starts with `e2e-` from the start of last month to the end of the month after next, and the `e2e-check-` items a device check leaves behind from a year before that. Then it creates the Workouts "E2E Sweet Spot" for today and "E2E Endurance" on the 15th of next month, the A Race "E2E Goal Race", a run, for tomorrow, and the Note "E2E Briefing", with one line of text, for today. Next, it uploads "E2E Ride", an 18-minute TCX ride with power from noon today, as an unpaired Activity with the `external_id` `e2e-ride`, so Activity Details has an Activity Profile to draw. Then it creates the Workout "E2E Threshold" for today, three steps over 20 minutes, and uploads "E2E Threshold Ride", a 20-minute ride from 09:00 that follows them, paired to it, with the `external_id` `e2e-threshold-ride`. Intervals.icu calculates its Compliance on upload, so Home, the week view and Workout Details show it. Then it writes the Weight 71.3 kg to yesterday's Wellness Entry, so Home's Waga card and the Waga screen show a measurement from yesterday, and clears the Weight in today's, so the Weight entry test adds a Weight on a day with no measurement. A run that stops after the test saved a Weight leaves it until the next seed clears it. A Wellness Entry has no `external_id`, so the seed sets only the Weight on those two days and clears nothing else: every earlier day it ran keeps its 71.3 kg. Then it writes Readiness, Sleep, Sleep Score, HRV and resting heart rate to the Wellness Entries of the five days before today, so every section of the Wellness screen opens on yesterday's night. It clears all five on today, and HRV (SDNN), which the card shows when HRV is missing, so Home's Wellness card shows no data for today and Home keeps the layout the other tests expect, even when an earlier run or Intervals.icu left a value there. On the days before that, they clear nothing: each day keeps the values of the last run that wrote it. With `GOOGLE_APPLICATION_CREDENTIALS` set, it then writes the Garmin data to staging Firestore with the Firebase Admin SDK, in the shapes of `docs/garmin-data-contract.md`: the test user's Garmin Connection document, connected since midnight a week ago, and one Garmin Wellness day, yesterday, after deleting every earlier Garmin Wellness day of the test user. That day's Sleep and HRV differ from Intervals.icu's, which win, and its resting heart rate matches yesterday's on Intervals.icu. Last, it clears that resting heart rate on Intervals.icu, so Garmin fills it. Every Wellness section still opens on the same values as without Garmin, and today stays empty. It writes no Garmin Activity, since a Withheld Activity can't be made through Intervals.icu's API. Nothing else on the athlete is touched. If the seed fails, the script stops before any test runs, naming the failed call. The seed is a separate step in the npm scripts because e2e 0.23 has no global setup and its `test.setup` isn't available on mobile.

Every test starts signed out. The fixture clears the app's state, and on iOS the keychain, where the Firebase session lives. Then it opens the app on the sign-in screen.

The output goes to `.e2e/`, which is gitignored except for the replay cache: the run's `report.json` and a `trace.md` page for each failed test in its folder under `.e2e/results/`. Traces contain the test email, so mask it before you paste one anywhere.

The replay cache, `.e2e/cache/`, is committed so another machine can replay recorded agent steps instead of recording them again. The cache leak check fails, naming only the files, when a cache file holds the test email, password or Intervals.icu key. Delete those files and record the step again without typing the value as plain text.

## Share the devices between worktrees

Every worktree uses the same simulator, emulator and test athlete, so the device lock and the build stamp live in one folder outside all worktrees: `~/.local/state/bh-cycling-app/e2e/`. `npm run e2e:lock -- status` prints it and who holds each platform.

- **Runs and builds hold the lock for their command.** `npm run e2e:ios|android` and `npm run e2e:build:ios|android` take the platform's lock when they start and release it when they end, also after a failure. When another run or build holds it, from any worktree, they stop at once and name the holder: its worktree, what it's for and its pid.
- **A stopped command stops what it started before it releases the lock.** On Ctrl-C, `kill <pid>` or a closed terminal, a run, a build or a sign-in stops the build, seed, suite or sign-in it started, and every process under it, waits up to 20 seconds for them to end, kills what is left, and only then releases the lock. It exits with 128 plus the signal's number, such as 143 for `kill`. `kill -9` skips all of this: the lock frees as soon as the script's pid is gone, while what it started may run on and install over the next holder's app. Stop a command with `kill <pid>`, never `kill -9`.
- **A device check holds it across commands.** `npm run e2e:lock -- take both --for "device check"` takes both platforms, or neither when either is held. `ios` or `android` takes one. `npm run e2e:lock -- release both` releases them. Only the worktree that took the hold can release it. Taking it again from the same worktree renews it.
- **Under its own device check, a worktree's commands go through.** Its builds, runs and seed don't stop, and don't release the hold when they end. Two runs or builds on one platform still stop each other, also from the same worktree.
- **The seed stops while another worktree's device check holds the devices,** on either platform, because it would change the test athlete under the check. Without one, an iOS and an Android run can still go side by side.
- **A lock left behind is taken over by the next command that wants it, which says that it did so.** A run's or a build's lock is left behind when its process is gone. A device check is left behind when its worktree is gone, or when nothing used it for 2 hours: no take, build or run from its worktree on either platform. A device check that drives the devices for longer without those commands takes the hold again to renew it.
- **Runs on Expo Simulators take no lock and skip the build check,** because they don't use the local devices. Their seed still stops while another worktree's device check holds the devices.

`scripts/e2e-lock.sh` holds the lock for a script: source it, call `hold_e2e_device ios|android "<purpose>"`, and start each long step with `run_e2e_step <command>`, so a signal reaches it. A Node script calls `takeDevices` and `releaseDevices` from `e2e/deviceLockStore.ts`. Before it changes the test athlete, the seed calls `refuseIfAthleteHeldByAnotherWorktree`, and check data calls `refuseUnlessDeviceCheckHoldsAthlete`. `e2e/support/deviceLock.ts` decides every take and release, and when check data may change the athlete.

## Prepare a device check

A device check drives the app on the e2e devices outside an e2e run. Two commands put the app and the test athlete into the state it needs. Both load `.env.local` themselves, so the agent that runs them never sees a secret. What a device check may change, and what stays off limits, is in [the agent e2e rules](agents/e2e-tests.md#prepare-a-device-check).

### Sign in

```sh
npm run e2e:sign-in:ios
npm run e2e:sign-in:android
```

Each runs `scripts/e2e-sign-in.sh`. It holds the platform's device lock while it runs, so another run, a build or another worktree's device check on that platform stops it at once. Under this worktree's own device check it goes through. On Android it checks the emulator's clock. Then it runs the build check, so it never opens an old bundle or another branch's app. Then it runs `e2e/device-check/sign-in.e2e.ts` under its own config, `e2e.device-check.config.ts`. Like every test, it clears the app's data first, and on iOS the keychain. Then the shared sign-in helper signs the test user in. e2e ends its device session without closing the app, so the app stays installed, signed in and open on Home after the command exits.

- It doesn't seed, so check data stays.
- It always runs on the local devices, even when a build id is set.
- It masks both test users' emails and passwords, the Intervals.icu key and any other email address in what it prints.
- Its report and traces go to `.e2e/sign-in/`, apart from the suite's. A trace holds the test email, so mask it before you quote one.
- The suite's config reads only `e2e/tests/`, so `npm run e2e:ios|android` and the cloud runs never run it.

### Check data

`npm run e2e:check-data` adds temporary Workouts, Races, Notes and Activities to the test athlete, removes them, and sets or clears the Weight and Wellness values the seed owns. `npm run e2e:check-data -- help` prints every command and option.

```sh
npm run e2e:lock -- take both --for "device check"
npm run e2e:check-data -- add race --name "Check Race" --date tomorrow --priority B --time 09:30
npm run e2e:check-data -- add workout --name "Check Workout" --date today --description="- 20m 60%"
npm run e2e:check-data -- add note --name "Camp" --date today --until today+2 --text "Three days in the hills."
npm run e2e:check-data -- add activity --name "Check Ride" --date yesterday --minutes 45 --watts 210 --device "Garmin Edge 540"
npm run e2e:check-data -- wellness --date yesterday --weight 120.5 --sleep-hours clear
npm run e2e:check-data -- window
npm run e2e:check-data -- remove
```

- **Only `e2e-check-` items.** Every Workout, Race, Note and Activity it creates gets an `external_id` that starts with `e2e-check-`, on a day the seed cleans, from the start of last month to the end of the month after next. It refuses other days and says why. A day is `YYYY-MM-DD`, `today`, `yesterday`, `tomorrow`, `today+N` or `today-N`, taken from the Mac's clock as the seed takes it.
- **Only the Weight and Wellness the seed owns.** `wellness` changes a value only on a day the seed writes or clears it: the Weight on yesterday and today; Readiness, Sleep, Sleep Score, HRV and resting heart rate on today and the five days before; HRV (SDNN) on today. `window` lists the days. `clear` removes a value.
- **The Wellness journal.** Before `wellness` first changes a value on a day, it reads the value from Intervals.icu and records it, or that there was none, in `wellness-journal.json` in the shared e2e folder. A later change to the same value keeps the first record. `remove` and every seed write the recorded values back, clearing those that had none, and drop a day from the journal only once its write succeeded, so running either again writes nothing. The seed does it before it writes its own values. So a value set on today or yesterday goes back even when the next seed runs on a later day, when it no longer owns that day.
- **Leftover items.** `remove` and every seed delete `e2e-check-` items from a year before the seed's window to its end, so an item from the first days of a window goes even after the month turns. `remove` leaves the seed's own `e2e-` items alone, and the seed deletes those only in its window.
- **Only under this worktree's device check.** Every command but `window` and `help` needs this worktree's hold on both platforms, and stops while any e2e run or build holds a platform, also one from this worktree. `--dry-run` prints what it would send, needs no lock and changes nothing.
- An Activity is a TCX ride with power and heart rate, uploaded as the seed uploads its rides. It starts at 07:00 unless `--time` says otherwise, apart from the seeded rides at 09:00 and noon. Give two Activities on one day different times, because Intervals.icu may take a second ride at the same time for a duplicate.
- A value that starts with `-`, such as Workout steps, goes after `=`: `--description="- 20m 60%"`.

## Run on Expo Simulators

Expo Simulators are the cloud iOS simulators and Android emulators that Expo hosts. Nothing runs the suite there automatically. You start a run from your machine, and only the device is in the cloud.

```sh
npm run e2e:cloud:ios
npm run e2e:cloud:android
```

Each script runs the cache leak check, then builds the `e2e` profile on EAS: a staging simulator app for iOS or a staging APK for Android. The first iOS build took 14 minutes and the first Android one 26. The script waits for the build and prints its id as `E2E_IOS_BUILD_ID=<id>` or `E2E_ANDROID_BUILD_ID=<id>`. Then it runs `npm run e2e:ios` or `npm run e2e:android` with that id set. The seed and the suite run on your machine, and `@e2e-dev/eas` leases a device that installs the build.

Every build uses EAS build credit. When only the tests changed, reuse a build by setting its id, and the script skips the build:

```sh
E2E_IOS_BUILD_ID=<id> npm run e2e:cloud:ios
```

The JS is bundled into the build, so reuse one only when the app code hasn't changed since it was built.

`@e2e-dev/eas` leases the device with your `eas login` session, or with `EXPO_TOKEN` when it's set. The seed and the suite read `.env.local` as in a local run, agent steps run on your own `claude` login, and the output lands in `.e2e/`. Run one at a time, because every run reseeds the same test athlete.

### How the cloud devices differ

- iOS runs 26.x on an `iPhone 17 Pro`, and the version can't be chosen. Local runs use iOS 27.
- The cloud iPhone's system language is English, so system sheets are in English. The sign-in helper taps "Not Now" there instead of "Nie teraz". The app itself stays in Polish.
- Password AutoFill can't be turned off on a cloud iPhone, so the save-password sheet can still show and make a test flaky.
- Android runs the Android 35 Google APIs x86_64 image on a `pixel_9`, which Expo marks as still in development. Local runs use Android 37.2 on arm64.
- Every command goes over the network, so steps are slower. A device takes about 2 to 3 minutes to start. Then the suite takes about 3 minutes on iOS and 2 on Android.
- The seed and the suite take "today" from your machine. The app takes it from the cloud device, whose timezone nothing can read. If the two differ, a run near midnight in either timezone may fail.

## Write a test

- Put it in `e2e/tests/` as `<flow>.e2e.ts`. Jest ignores `*.e2e.ts` files, and e2e runs only `e2e/tests/**/*.e2e.ts`.
- Import `test` from `../support/fixtures`, not from `@e2e-dev/mobile`, so the test starts signed out. Sign in with `signIn(screen)` from `../support/signIn`.
- Follow the locator rules in `CODING_STANDARDS.md`. Match visible text with a regex, reach fields by placeholder, and add a `testID` only when text is ambiguous or missing.
- Reach what iOS's accessibility tree merges or hides through the helpers in `e2e/support/locators.ts`. "iOS accessibility facts" in `docs/agents/e2e-tests.md` lists each fact and its helper.
- Assert only on the seeded Workouts, Race, Note and ride, by name, on the seeded Weight, Wellness and Garmin Connection, and on a Weight the test entered on the day the seed clears.
- Give a test that needs the seed's Garmin data the option `{ skip: garminSeedSkipReason(process.env) }` from `../support/garminSeedTarget`, so it skips when the seed had no credentials to write it. Never confirm the Garmin disconnect dialog: it deletes the seeded connection, which only the next seed with credentials writes again.
- Confirm a React Native `Alert` by locator on its button text, with `/i`, because Android may report the button in capitals. Don't use `device.alert('accept')`, which matches only English labels on iOS. A locator reaches the alert on both platforms.
- On iOS, an accessible element hides the elements inside it. A `testID` inside a button, such as `calendar-today` inside a Calendar day, isn't in the tree, so reach the button instead.
- Scroll to a row below the fold with `screen.scrollUntilVisible(locator)` before you tap it.
- Let `test` infer its fixture types. Typing them as `any` stops `tsc` checking the `expect` calls.
- Don't put a suite test in `e2e/device-check/`. It holds the device check's sign-in, which only `e2e.device-check.config.ts` loads.
- Don't name a support file `test.ts` or `*.test.ts`, because Jest runs any file with that name. Jest tests of e2e support code, such as the seed planner, go in a `__tests__/` folder beside it.

## Known issues

- **`ENGINE_FAILURE: perform fill failed: Android fill verification failed`, with the field left empty:** a different agent-device version, such as T3 Code's, installed its own helper keyboard on the emulator, and the e2e engine can't type through it. `scripts/e2e-reset-helpers.sh` removes it before every Android run and sign-in. If it still happens, close the other agent-device session and run again.
- **iOS taps fail with `display 1 has no usable touchscreen HID service`:** restart the simulator, as the error says. The app keeps its data and sign-in.
- **`ENGINE_FAILURE: device … is owned by session …`:** another agent-device session holds the device, most often T3's Device panel. Close the Device panel, or the other session, and run again.
- **iOS keyboard covers the sign-in button.** With the keyboard up, `/^Zaloguj się$/` matches only the screen title, and tapping it just closes the keyboard. The sign-in helper submits with the keyboard's Done key instead, then taps "Nie teraz" (or "Not Now" on Expo Simulators' English iOS) if iOS offers to save the password.
- **iOS reports a full-screen "Toolbar" over the Calendar header.** A locator tap on "Następny" or "Dziś" fails with "covered by the toolbar", though nothing covers it on screen. The Calendar test taps the middle of the button's bounding box with `screen.tapAt`.
- **Screenshots aren't redacted.** Never type the real password into a field that isn't secure, even to debug. A failure screenshot would show it.
- **"Nieprawidłowy e-mail lub hasło." at sign-in:** staging rejected `E2E_USER_EMAIL` and `E2E_USER_PASSWORD`, or the unverified pair. Fix them in `.env.local` before you run again, because Firebase blocks an account for a while after many failed sign-ins.
- **Android infra flakes under load:** `adb timed out after 10000ms` while preparing the device, or `app.clearState` reporting that the app "remained foreground after close". Run again when the Mac is less busy.
- **iOS build fails with `lipo: write() failed, errno=28`:** the disk is full. An iOS Release build needs about 11 GB of DerivedData. Free space, then rerun only the build step, which reuses the DerivedData: `APP_ENV=staging LANG=en_US.UTF-8 npx expo run:ios --configuration Release --no-bundler --device "BH e2e iPhone"`.
- **iOS build fails with `MapLibre/MapLibre.h not found`:** the native project is stale. Build with `npm run e2e:build:ios`, which always prebuilds clean.
- **CocoaPods crashes inside its error reporter:** `LANG` isn't `en_US.UTF-8`. The build script sets it, so this only happens when you run `expo` by hand.
- **The Android build hangs on `OutOfMemoryError: Metaspace`:** Gradle didn't get its memory settings. `app.config.ts` sets `org.gradle.jvmargs` through the `withGradleMemory` plugin, so check that `android/gradle.properties` has `-Xmx4096m -XX:MaxMetaspaceSize=1536m` after prebuild.
- **The build ends with "Opening exp+black-horse-cycling-app://expo-development-client/…":** harmless. The Release build launches normally.
- **`device.setOrientation` fails on Android while the app holds its orientation:** it waits for the display to turn, and Landscape View locks it sideways, so it ends in `ENGINE_FAILURE: … could not confirm the display rotation`. The Landscape View test turns the device upright on iOS only; the device checks cover Android.
- **A run that crosses midnight may fail.** The seed and the tests take "today" from the Mac's clock, which the simulator and emulator share.
- **The emulator's clock can fall behind the Mac's** after the emulator resumes from a snapshot. `npm run e2e:android` stops when they are more than a minute apart, because the seeded days would not match. Cold-boot the emulator: `adb -s emulator-5554 emu kill`, wait until the `qemu-system` process exits, then `$ANDROID_HOME/emulator/emulator -avd BH_e2e_Pixel -no-snapshot-load`. Wait about a minute after boot, or the first test fails with `ENGINE_FAILURE: … Can't find service: package`.
- **`SDK location not found` in the Android build:** the SDK isn't at `$HOME/Library/Android/sdk`, the path the e2e scripts fall back to. Export `ANDROID_HOME` with its path and build again.
