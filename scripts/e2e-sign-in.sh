#!/usr/bin/env bash
# Signs the e2e test user in on one platform for a device check, and leaves the
# app installed, signed in and open on Home.
#   bash scripts/e2e-sign-in.sh ios|android
# It holds the platform's shared device lock while it runs, and a signal stops
# the sign-in before the lock goes. On Android it checks the emulator's clock
# and resets agent-device's helper apps first. The build check stops it when the
# installed build has other app code than this worktree. It clears the app's data
# first, like every e2e test, and doesn't seed. It prints no credential.
set -euo pipefail

platform="${1:-}"

case "$platform" in
  ios | android) ;;
  *)
    echo "Usage: bash scripts/e2e-sign-in.sh ios|android" >&2
    exit 1
    ;;
esac

if [[ $# -gt 1 ]]; then
  echo "Usage: bash scripts/e2e-sign-in.sh ios|android" >&2
  exit 1
fi

if [[ "$platform" == android ]]; then
  export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
fi

source scripts/e2e-lock.sh
hold_e2e_device "$platform" "device check sign-in"

if [[ "$platform" == android ]]; then
  bash scripts/e2e-check-clock.sh
  bash scripts/e2e-reset-helpers.sh
fi

npm run e2e:check-build -- "$platform"
run_e2e_step node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/deviceCheckSignIn.ts "$platform"
