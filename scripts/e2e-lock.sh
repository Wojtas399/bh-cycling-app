#!/usr/bin/env bash
# Source this, call hold_e2e_device ios|android "<purpose>", then start each long
# step with run_e2e_step <command> [args...]. It holds the platform's shared e2e
# device lock until this shell exits, also on a failure, and fails at once,
# naming the holder, when another run, build or another worktree's device check
# holds it. Under this worktree's own device check it goes through and leaves
# that hold in place.
#
# On INT, TERM or HUP it stops the running step and every process it started,
# waits until they are gone, and only then releases the lock, so a stopped build
# or run can't install over the next holder's app. It exits 128 plus the signal
# number. kill -9 skips this: see docs/e2e.md.

e2e_lock_cli="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/e2e/deviceLock.ts"
e2e_held_platform=
e2e_step_pid=
e2e_step_grace_seconds=20

e2e_process_tree() {
  local child

  for child in $(pgrep -P "$1"); do
    e2e_process_tree "$child"
  done

  echo "$1"
}

e2e_still_running() {
  local pid

  for pid in "$@"; do
    if kill -0 "$pid" 2>/dev/null; then
      echo "$pid"
    fi
  done
}

e2e_stop_step() {
  local tree running deadline

  [[ -n "$e2e_step_pid" ]] || return 0

  tree="$(e2e_process_tree "$e2e_step_pid")"
  # shellcheck disable=SC2086
  kill -TERM $tree 2>/dev/null || true

  deadline=$((SECONDS + e2e_step_grace_seconds))
  # shellcheck disable=SC2086
  running="$(e2e_still_running $tree)"

  while [[ -n "$running" && $SECONDS -lt $deadline ]]; do
    sleep 0.2
    # shellcheck disable=SC2086
    running="$(e2e_still_running $running)"
  done

  if [[ -n "$running" ]]; then
    # shellcheck disable=SC2086
    kill -KILL $running 2>/dev/null || true
  fi

  wait "$e2e_step_pid" 2>/dev/null || true
  e2e_step_pid=
}

e2e_on_exit() {
  trap '' INT TERM HUP
  e2e_stop_step

  if [[ -n "$e2e_held_platform" ]]; then
    node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$e2e_lock_cli" \
      command-end "$e2e_held_platform" --pid "$$" || true
  fi
}

trap e2e_on_exit EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

hold_e2e_device() {
  local platform="$1" purpose="$2"

  e2e_held_platform="$platform"
  node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON "$e2e_lock_cli" \
    command-start "$platform" --for "$purpose" --pid "$$"
}

# A step runs in the background and the shell waits for it, because bash runs a
# signal's trap only once a foreground command ends. Its stdin stays the
# shell's, where a background job would get /dev/null.
run_e2e_step() {
  local status=0

  "$@" <&0 &
  e2e_step_pid=$!
  wait "$e2e_step_pid" || status=$?
  e2e_step_pid=

  return "$status"
}
