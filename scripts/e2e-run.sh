#!/usr/bin/env bash
# Runs the e2e suite on one platform, one run at a time per platform.
#   bash scripts/e2e-run.sh ios|android [e2e/tests/<file>.e2e.ts ...]
# Runs the build check, the cache leak check and the seed first, and on Android
# the clock check and the helper reset before them. It holds the platform's
# shared device lock, so a second run, a build or another worktree's device check
# on the same platform fails fast instead of fighting over the device. A signal
# stops the seed or the suite before the lock goes.
set -euo pipefail

platform="${1:-}"

case "$platform" in
  ios | android) shift ;;
  *)
    echo "Usage: bash scripts/e2e-run.sh ios|android [test files...]" >&2
    exit 1
    ;;
esac

case "$platform" in
  ios) build_id="${E2E_IOS_BUILD_ID:-}" ;;
  android)
    build_id="${E2E_ANDROID_BUILD_ID:-}"
    export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
    ;;
esac

source scripts/e2e-lock.sh

# A run on Expo Simulators leaves the local device alone, so it takes no device
# lock, and the build check, which is about the local device, doesn't apply.
if [[ -z "$build_id" ]]; then
  hold_e2e_device "$platform" "e2e run"

  if [[ "$platform" == android ]]; then
    bash scripts/e2e-check-clock.sh
    bash scripts/e2e-reset-helpers.sh
  fi

  npm run e2e:check-build -- "$platform"
fi

npm run e2e:check-cache
run_e2e_step npm run e2e:seed
run_e2e_step env E2E_TELEMETRY_DISABLED=1 npx e2e run --target "$platform" "$@"
