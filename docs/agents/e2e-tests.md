# E2E tests

How agents run and write the end-to-end suite. `docs/e2e.md` is the full guide: device setup, env variables, build, run commands and known issues. ADR 0011 says why the suite is built this way.

## Run the suite

1. Rebuild if app code changed since the last build, because the JS is bundled into it: `npm run e2e:build:ios` or `npm run e2e:build:android`.
2. Run `npm run e2e:ios` or `npm run e2e:android`. Both run the build check, the cache leak check and the seed first. The build check fails when the build installed on the shared device has other app code than this worktree, whoever built it: rebuild, then run again. Runs and builds hold the platform's shared device lock, so a second one on the same platform, from any worktree, stops at once and names the holder. To run one file, pass it after `--`: `npm run e2e:ios -- e2e/tests/<file>.e2e.ts`. Never run `npx e2e run` directly: it skips the lock, the checks and the seed.
3. To run on Expo Simulators instead, run `npm run e2e:cloud:ios` or `npm run e2e:cloud:android`. Each builds on EAS, which uses build credit, and agents are denied them, so ask the owner to run it. Set `E2E_IOS_BUILD_ID` or `E2E_ANDROID_BUILD_ID` to reuse a build.
4. The seed writes the Garmin data only when `GOOGLE_APPLICATION_CREDENTIALS` points at the staging admin credentials. Without it, it skips that part and says so, and the Garmin tests skip. Never read or print the credentials file. The seed refuses any project other than staging.
5. Read the results from `.e2e/report.json` and each failed test's `trace.md` under `.e2e/results/`.

## Rules

- **Never read or print `.env.local`.** The config loads it. A missing variable shows up as `CONFIG_LOAD_FAILED`, naming it. `docs/e2e.md` lists the variable names.
- **Mask the test email** before you quote a trace or the report: `sed -E 's/[^ "]+@[^ "]+/<email>/g'`.
- **Keep the e2e devices free.** One run at a time per device, and no other agent-device session on "BH e2e iPhone" or `BH_e2e_Pixel` during a run, including T3's Device panel. A held device fails the run with `ENGINE_FAILURE: device … is owned by session …`.
- **The device lock is shared by every worktree.** It lives in `~/.local/state/bh-cycling-app/e2e/` with the build stamp. Before you drive the devices outside an e2e run, as a device check does, take it: `npm run e2e:lock -- take both --for "device check"`, and release it at the end, also after a failure: `npm run e2e:lock -- release both`. Your own builds, runs and seed go through under it. When a command stops because another worktree holds a platform, wait, and never delete the lock files. A lock left behind is taken over by the next command, by the rule in `docs/e2e.md`. `npm run e2e:lock -- status` shows who holds what.
- **Never type the real password into a field that isn't secure,** and never put a secret in an agent step. Screenshots aren't redacted.
- **An agent step never types a credential or personal value as plain text.** The replay cache in `.e2e/cache` is committed, and a recording keeps what the step typed. Credentials go through `credentials`, or the step uses a locator `fill`. `npm run e2e:check-cache` runs before the seed and fails when a cache file holds the test email, password or Intervals.icu key. It names only the files: delete them and record the step again.
- **The seed stops while another worktree's device check holds the devices,** because it would change the test athlete under it.
- **Leave the test athlete's data to the seed.** The seed owns only events and Activities whose `external_id` starts with `e2e-`, the Weight in yesterday's and today's Wellness Entries, and Readiness, Sleep, Sleep Score, HRV and resting heart rate in the Wellness Entries of today, which it clears along with HRV (SDNN) so the Home Wellness card shows no data for today, and the five days before it. With `GOOGLE_APPLICATION_CREDENTIALS` set, it also owns the test user's Garmin Connection document, which it writes as connected, and all of the test user's Garmin Wellness, which it replaces with one day, yesterday. It then clears yesterday's resting heart rate on Intervals.icu, so Garmin fills it. Don't create, edit or delete anything else on the test athlete or the test user. The exceptions are the Weight the Weight entry test adds, changes and deletes on today, the test user's Weight and Wellness switches (each Weight test turns Waga on and back off, the Wellness test turns Wellness on, then off and back on, and the Garmin Wellness test turns it on), and a device check's data, below. Never confirm the Garmin disconnect dialog: only tap Anuluj.
- **Write tests by `CODING_STANDARDS.md`:** locators first, a `testID` only when visible text is ambiguous or missing, `agent.act` only as a fallback, no `agent.assert`.

## Prepare a device check

A device check drives the devices outside an e2e run, under this worktree's hold on both platforms: `npm run e2e:lock -- take both --for "device check"`. This section owns its rules for the test athlete and the test user. `docs/e2e.md` says how the commands work.

- **Sign in** with `npm run e2e:sign-in:ios` or `npm run e2e:sign-in:android`. It clears the app's data and leaves the app signed in on Home. It runs the build check, so rebuild first when it says the build has other app code. It doesn't seed and prints no credential. A trace under `.e2e/sign-in/results/` still holds the test email, so mask it before you quote it.
- **Add check data** with `npm run e2e:check-data`. `-- help` lists its commands and options, and `-- window` the days each Weight and Wellness value may change. Try a command with `--dry-run` first: it changes nothing and needs no lock.
- **Clean up** with `npm run e2e:check-data -- remove`, then `npm run e2e:seed` as the last step, also after a failure. Each writes back the Weight and Wellness values check data changed and deletes the check items, also on a later day than the check, so the next seed cleans up after a run that stopped halfway.

A device check may change only this, besides what the seed owns:

- Workouts, Races, Notes and Activities whose `external_id` starts with `e2e-check-`, on the days the seed cleans. The command gives every item that prefix and refuses other days.
- The Weight and Wellness values the seed owns, on the days it owns them. The command refuses the rest.
- The test user's Weight and Wellness switches, turned back to how it found them before the seed runs.

These stay off limits. Report a point that needs one as `BLOCKED`, never work around it:

- withdrawing Health Data Consent
- disconnecting Intervals.icu
- deleting the test account
- changing its password
- anything in production

Check data commands, except `window`, `help` and `--dry-run`, stop without this worktree's hold on both platforms, and while any e2e run or build holds a platform. When one stops because another worktree holds the devices, wait. Never edit the lock files or the Wellness journal in the shared e2e folder.

## iOS accessibility facts

These are facts about iOS's accessibility tree and system UI. Each one has a helper in `e2e/support/locators.ts`, `e2e/support/calendar.ts` or the fixture. Use the helper, so a test needs no comment to explain its locator.

- **An accessible element hides what's inside it.** A button, such as a Note card, a Race tile, a Workout tile, a week row or a Calendar day, is one node read by its composed label, and its visible text and any `testID` inside it, such as `calendar-today`, aren't in the tree. The Activity Profile card is one image, so its axis labels aren't nodes either. Reach these by label with `byComposedLabel`. A week row's label opens with its Workout Status, so build it with `weekRowLabel({ status, name })`. A Workout tile's label reads its Compliance as "zgodność z planem N%", caption first, so find it with `workoutTileReadingCompliance(name)`.
- **The engine reports iOS's header trait as "other", not "heading".** Find a heading, such as a week view day rail, by its label, not by role.
- **A pushed screen keeps the screen below it in the tree.** Under Workout Details or Note Details, the Home tile or card is still there, and its label starts with the same name. Match a details title whole with `wholeText`.
- **A readout's rows sit beside its node, not inside it.** Find the Scrub Readout's reading on the screen, not inside the readout's `testID`.
- **iOS reports a full-screen "Toolbar" over the Calendar header.** A locator tap on "Następny", "Dziś" or the view toggle fails as covered, though nothing covers it. `tapThroughCalendarToolbar` taps the middle of the target's bounds instead.
- **A row scrolled into view can stop under the tab bar.** `tapClearOfTabBar` waits until the list stops moving, because on Android a tap during the fling only stops the scroll. It swipes only when the tab bar covers the row, since a needless swipe pushes a row near the top under the header.
- **A card scrolled far off the screen leaves the tree, above as well as below,** and a tab keeps its scroll position when you come back to it. Home still scrolled to Wellness has no Fitness card node, so even `toBeAttached` fails. `scrollBackUpTo` scrolls up until the card shows. Check that a card is gone where it would show, not from the other end of the screen.
- **A day sheet stops growing at 70% of the screen and scrolls inside, and on Android a sheet taller than half the screen opens partly expanded (ADR 0003).** Today's sheet holds three tiles before the Notes, so on Android its Note card starts below the screen's edge, out of the tree, and a swipe on the sheet's content doesn't lift the sheet. `tapAtEndOfSheet` drags the Material "Drag handle" up when the tree has one, swipes the sheet to its end, waits until the card stops moving, then taps it.
- **The keyboard covers the "Zaloguj się" button.** A locator then finds only the screen title, and tapping it just closes the keyboard. `tapKeyboardDone` submits with the keyboard's Done key.
- **iOS may offer to save the password in a system sheet over the app,** in Polish on the local simulator and in English on Expo Simulators. `dismissSavePasswordSheet` taps "Nie teraz" or "Not Now" when it shows.
- **A React Native `Alert` is the platform's own dialog,** and its buttons are in the tree on both platforms. `device.alert('accept')` matches only English labels like "OK" on iOS, and Android may report a button in capitals. `tapAlertButton` taps the button by its text, in any case.
- **A `Modal`'s content isn't nested under the `testID` inside it.** Landscape View's `landscape-view` node has no children in the tree, so a locator scoped to it finds nothing. While a `Modal` is open it is all the tree holds, so find what's in it on the screen.
- **On iOS the Firebase session lives in the keychain,** which `app.clearState()` leaves behind. The `signedOut` fixture clears the keychain too.
