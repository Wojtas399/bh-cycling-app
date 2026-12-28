# Devices

How a device check drives the e2e simulator and emulator, changes their settings and captures evidence. Read `docs/agents/e2e-tests.md` too: its device rules hold here.

_Unconfirmed_ marks a command not yet tried on these devices. Ticket #669 tries each one. Until then, when an unconfirmed command fails or has no effect, the point that needs it is `BLOCKED` with the command's output, and #669 turns what isn't reliable into kind D.

## The devices

- **iOS:** the simulator "BH e2e iPhone". Its UDID and state: `xcrun simctl list devices "BH e2e iPhone"`. Boot it with `xcrun simctl boot <udid>`.
- **Android:** the emulator `BH_e2e_Pixel`. `adb devices` lists the running emulators, and `adb -s <serial> emu avd name` prints `BH_e2e_Pixel` for the right one. Boot it in the background with `$ANDROID_HOME/emulator/emulator -avd BH_e2e_Pixel`, then `adb -s <serial> wait-for-device`.
- **The app:** `com.wojtas.blackhorsecyclingapp.staging` on both, the e2e staging Release build. The app sets its own dark look, so the system appearance changes only system UI, such as alerts and the keyboard.

## Driving the app

- When the session has device tools, use them. In T3 Code, load `device_list`, `device_open`, `device_screenshot` and `device_close` with ToolSearch. `device_open` returns a bound agent-device command: run every launch, tap, screenshot and recording through it.
- Otherwise use the repo's agent-device, with a session and the device named on every command: `npx agent-device <command> --session device-check-ios --device "BH e2e iPhone"`, or `--session device-check-android --serial <serial>`.
- `npx agent-device help manual-qa` shows the routine loop, and `npx agent-device help <command>` the exact flags. The help is local and starts no device. The loop: `open com.wojtas.blackhorsecyclingapp.staging`, `snapshot -i`, `press <ref> --settle`, `fill <ref> "<text>" --settle`, `wait text "<text>"`, `screenshot <path>`, `close`.
- An open session holds the device. Close it before `npm run e2e:sign-in:<platform>` or a build, or the e2e engine stops with `ENGINE_FAILURE: device … is owned by session …`. Close only your own sessions, and leave the devices running: no `--shutdown`.
- Type no credential. Signing in goes through `npm run e2e:sign-in:<platform>` only.

## Proving

- **A behaviour:** `wait text`, `is`, `get` or the `--settle` diff shows the expected result. Save a screenshot of the result, and the `snapshot` output when the result is a label or a state.
- **A persisted choice:** make it, leave the screen and come back, and check. Then relaunch without clearing data, `open com.wojtas.blackhorsecyclingapp.staging --relaunch`, which ends the app and starts it again with its data and the keychain kept, and check again. `npm run e2e:sign-in:<platform>` and `settings clear-app-state` wipe the data, so they never serve this check.
- **A layout jump:** record the cold start. `record start <evidence folder>/<point>-cold-start.mp4 --scope device`, then `open com.wojtas.blackhorsecyclingapp.staging --relaunch`, `wait stable`, `record stop`. Then `record contact-sheet <evidence folder>/<point>-cold-start.mp4 --out <evidence folder>/<point>-cold-start.png` lays the changed frames side by side: an element that shows and then moves is a `FAIL`. Without a recording, take `snapshot --json` several times in quick succession right after the relaunch and compare the element's rectangle. _Unconfirmed:_ recording across a relaunch.
- **A label:** `snapshot` lists each element's role and label. Save its output. It is the accessibility tree, not what VoiceOver or TalkBack say aloud.

## Settings

Read each value before the run changes it, and put back exactly that value at the end. After a change, relaunch the app with `open … --relaunch` so it reads the new value.

| Setting           | iOS: read, then set                                                                                                     | Android: read, then set                                                                                                                               |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text size         | `xcrun simctl ui <udid> content_size`, then `xcrun simctl ui <udid> content_size accessibility-extra-extra-extra-large` | `adb -s <serial> shell settings get system font_scale`, then `adb -s <serial> shell settings put system font_scale 2.0`                               |
| Increase Contrast | `xcrun simctl ui <udid> increase_contrast`, then `xcrun simctl ui <udid> increase_contrast enabled`                     | `adb -s <serial> shell settings get secure high_text_contrast_enabled`, then `adb -s <serial> shell settings put secure high_text_contrast_enabled 1` |
| Appearance        | `xcrun simctl ui <udid> appearance`, then `xcrun simctl ui <udid> appearance light`                                     | `adb -s <serial> shell cmd uimode night`, then `adb -s <serial> shell cmd uimode night yes`                                                           |
| Offline           | No switch: the simulator uses the Mac's network                                                                         | `adb -s <serial> shell settings get global airplane_mode_on`, then `adb -s <serial> shell cmd connectivity airplane-mode enable`                      |

- **Restore** with the set command and the value read. On Android, a value never set reads `null`: restore it with `adb -s <serial> shell settings delete system font_scale` or `… settings delete secure high_text_contrast_enabled`. Airplane mode goes back with `cmd connectivity airplane-mode disable` when it read `0`.
- **agent-device** sets text size and appearance too, with `settings text-size accessibility-extra-extra-extra-large` and `settings appearance light`, where the session's rules ask for it. Restore still uses the exact value read here.
- **Text size on Android:** _unconfirmed_ that 2.0 is the largest scale the emulator's Settings offer, and that the app grows with it after a relaunch.
- **Increase Contrast on Android:** the app reads `high_text_contrast_enabled`, the key React Native's AccessibilityInfo reads. _Unconfirmed_ that the shell may write it, and that the app picks it up when it comes back to the foreground.
- **Appearance and airplane mode on Android:** _unconfirmed_, including what `cmd uimode night` prints when read.
- **Offline on iOS:** agent-device's `settings wifi` and `settings airplane` change only the simulator's status bar. Check an offline point on Android. On iOS it is kind D, and only when the change has iOS-only code on that path.
- **Screen readers:** VoiceOver and TalkBack change how taps work, so they stay off. Labels are checked in the accessibility tree.

## Evidence

Everything goes under `.e2e/device-check/`, which git ignores: the run's `ledger.md`, and one folder per checked commit with `list.md` and a folder per platform holding the results (`round-<n>.md`) and the evidence files. These files show the test email and health data. They stay on this Mac: no commit, PR, issue or upload.
