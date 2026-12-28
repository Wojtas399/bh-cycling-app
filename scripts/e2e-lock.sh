#!/usr/bin/env bash
# Source this, then call hold_e2e_device ios|android "<purpose>". It holds the
# platform's shared e2e device lock until this shell exits, also on a failure,
# and fails at once, naming the holder, when another run, build or another
# worktree's device check holds it. Under this worktree's own device check it
# goes through and leaves that hold in place. See docs/e2e.md.

e2e_lock_cli="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/e2e/deviceLock.ts"

hold_e2e_device() {
  local platform="$1" purpose="$2"

  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$e2e_lock_cli" \
    command-start "$platform" --for "$purpose" --pid "$$"
  # shellcheck disable=SC2064
  trap "node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON '$e2e_lock_cli' command-end '$platform' --pid '$$'" EXIT
}
