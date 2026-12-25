#!/usr/bin/env bash
# Fails when the e2e emulator's clock is off from the Mac's. The seed and the
# tests take "today" from the Mac, and an emulator resumed from a snapshot can
# be days behind.
#   bash scripts/e2e-check-clock.sh
set -euo pipefail

avd="${E2E_ANDROID_DEVICE:-BH_e2e_Pixel}"
adb="${ANDROID_HOME:-$HOME/Library/Android/sdk}/platform-tools/adb"
max_drift_seconds=60

for serial in $("$adb" devices | awk '/^emulator-.*device$/ { print $1 }'); do
  name="$("$adb" -s "$serial" emu avd name </dev/null | head -1 | tr -d '\r')"
  [[ "$name" == "$avd" ]] || continue

  device_now="$("$adb" -s "$serial" shell date +%s </dev/null | tr -d '\r')"
  drift=$(($(date +%s) - device_now))

  if ((${drift#-} > max_drift_seconds)); then
    echo "e2e: the clock on $avd is ${drift#-} s off from the Mac's, so the seeded days won't match." >&2
    echo "e2e: cold-boot it: '$adb -s $serial emu kill', wait for it to exit, then start it with -no-snapshot-load." >&2
    exit 1
  fi

  echo "E2E clock check: $avd matches the Mac's clock."
  exit 0
done

echo "E2E clock check: $avd isn't running, skipped."
