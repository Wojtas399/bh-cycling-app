#!/usr/bin/env bash
# Builds the staging Release app, JS bundled in, from a clean prebuild and
# installs it on the e2e simulator or emulator, holding the platform's shared
# device lock while it runs. A signal stops the build before the lock goes.
#   bash scripts/e2e-build.sh ios|android
set -euo pipefail

platform="${1:-}"

case "$platform" in
  ios | android) ;;
  *)
    echo "Usage: bash scripts/e2e-build.sh ios|android" >&2
    exit 1
    ;;
esac

source scripts/e2e-lock.sh
hold_e2e_device "$platform" "e2e build"

# The e2e config runs against the staging bundle id, whatever .env.local says.
export APP_ENV=staging

# The e2e build reports nothing to Sentry, whatever .env.local says. A value
# set here wins over .env.local, and a DSN that isn't an https URL turns Sentry
# off, as in the e2e profile in eas.json. With no auth token on this machine, the
# Sentry build steps would fail the build, so they upload no source maps.
export EXPO_PUBLIC_SENTRY_DSN=off
export SENTRY_DISABLE_AUTO_UPLOAD=true

# Stamped before the build, so an edit made while it runs still counts as unbuilt.
stamp="$(node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/buildStamp.ts print)"

# The build may replace the installed app and then fail or be stopped, so the
# old stamp goes first, and a new one is written only on success.
node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/buildStamp.ts forget "$platform"

case "$platform" in
  ios)
    # CocoaPods 1.16 on Ruby 4 crashes in its error reporter without it.
    export LANG=en_US.UTF-8
    run_e2e_step npx expo prebuild --clean --platform ios
    run_e2e_step npx expo run:ios --configuration Release --no-bundler \
      --device "${E2E_IOS_DEVICE:-BH e2e iPhone}"
    ;;
  android)
    # Agent and editor shells often start without it, and Gradle then fails.
    export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
    run_e2e_step npx expo prebuild --clean --platform android
    run_e2e_step npx expo run:android --variant release --no-bundler \
      --device "${E2E_ANDROID_DEVICE:-BH_e2e_Pixel}"
    ;;
esac

node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON e2e/buildStamp.ts write "$platform" "$stamp"
