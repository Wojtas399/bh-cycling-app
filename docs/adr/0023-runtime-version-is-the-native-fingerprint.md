# Runtime version is the native fingerprint, not the app version

## Status

Accepted

## Context

EAS Update sends an update to every build on its channel with the same `runtimeVersion`. The build number plays no part. With `runtimeVersion` set to the app version, builds 3.0.0 (8) and 3.0.0 (9) share the runtime `3.0.0`. If (9) adds native code, an update made for (9) also reaches (8), which lacks that code and breaks. Testers can't tell why until someone says there's a new build.

In this app `main` publishes OTA updates to Dev builds and changes native code many times within one app version. The EAS dashboard shows the runtime as a hash and can't filter builds by app version. That was the reason to consider the app version.

## Decision

`runtimeVersion` stays `{ policy: 'fingerprint' }` on every channel. A native change gives a new runtime, so no update can reach a build with different native code. To list builds by app version, use the CLI:

```sh
eas build:list --app-version 0.2.0
eas build:list --app-version 0.2.0 --platform android --channel staging
```

### Considered and rejected

- **`policy: 'appVersion'` everywhere:** the dashboard filters by version, but Dev builds get the mismatch above, or every native PR on `main` must bump the version, which breaks the rule that the patch digit is bug fixes only.
- **App version on `staging` and `production`, fingerprint on `dev`:** safe only with a guard in `scripts/release.sh` that stops a native change on an `rc/*` branch that already has a build. It means two runtime schemes and a new guard, only to filter in the dashboard.

## Consequences

- The dashboard's Runtime column and filter show the hash, which differs per platform. The app version is in the Build column title.
- The release flow's choice between a build and an OTA update, the `Native fingerprint` check and the `ships: store` label all rest on the fingerprint.
