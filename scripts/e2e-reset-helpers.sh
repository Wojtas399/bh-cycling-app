#!/usr/bin/env bash
# Removes agent-device's Android helper apps from the e2e emulator when another
# agent-device put a different version there, such as T3 Code's. The e2e engine
# keeps a newer helper instead of installing its own, and then can't fill a text
# field. The next session of either one installs the version it needs.
#   bash scripts/e2e-reset-helpers.sh
set -euo pipefail

avd="${E2E_ANDROID_DEVICE:-BH_e2e_Pixel}"
adb="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb"
wanted="$(node -p 'JSON.parse(fs.readFileSync("node_modules/agent-device/package.json")).version')"

for serial in $("$adb" devices | awk '/^emulator-.*device$/ { print $1 }'); do
  name="$("$adb" -s "$serial" emu avd name </dev/null | head -1 | tr -d '\r')"
  [[ "$name" == "$avd" ]] || continue

  for helper in com.callstack.agentdevice.imehelper com.callstack.agentdevice.snapshothelper; do
    installed="$("$adb" -s "$serial" shell dumpsys package "$helper" </dev/null |
      sed -n 's/^ *versionName=//p' | head -1 | tr -d '\r')"

    if [[ -n "$installed" && "$installed" != "$wanted" ]]; then
      echo "e2e: removing $helper $installed from $avd, because this repo's agent-device is $wanted."
      "$adb" -s "$serial" uninstall "$helper" </dev/null >/dev/null
    fi
  done
done
