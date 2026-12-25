#!/usr/bin/env bash
# Runs the e2e suite on one platform, one run at a time per platform.
#   bash scripts/e2e-run.sh ios|android [e2e/tests/<file>.e2e.ts ...]
# Runs the build check, the cache leak check and the seed first, and on Android
# the clock check before them. A second run
# on the same platform fails fast instead of fighting over the device.
set -euo pipefail

platform="${1:-}"

case "$platform" in
  ios | android) shift ;;
  *)
    echo "Usage: bash scripts/e2e-run.sh ios|android [test files...]" >&2
    exit 1
    ;;
esac

lock_dir=".e2e/run-$platform.lock"
mkdir -p .e2e

if ! mkdir "$lock_dir" 2>/dev/null; then
  holder="$(cat "$lock_dir/pid" 2>/dev/null || true)"
  if [[ -n "$holder" ]] && kill -0 "$holder" 2>/dev/null; then
    echo "e2e: an $platform run is already going (pid $holder). Wait for it to finish." >&2
    exit 1
  fi
  echo "e2e: taking over a stale $platform lock (pid ${holder:-unknown} is gone)." >&2
  rm -rf "$lock_dir"
  mkdir "$lock_dir"
fi

echo $$ > "$lock_dir/pid"
trap 'rm -rf "$lock_dir"' EXIT

if [[ "$platform" == android ]]; then
  export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"

  if [[ -z "${E2E_ANDROID_BUILD_ID:-}" ]]; then
    bash scripts/e2e-check-clock.sh
  fi
fi

npm run e2e:check-build -- "$platform"
npm run e2e:check-cache
npm run e2e:seed
E2E_TELEMETRY_DISABLED=1 npx e2e run --target "$platform" "$@"
