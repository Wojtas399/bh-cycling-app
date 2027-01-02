# Garmin Connection data contract

The boundary between the app and the private backend that runs the **Garmin Connection** (ADR 0021, ADR 0022, Spec #594). The backend talks to Garmin, stores what Garmin sends and writes it in the shapes below. The app only reads them. Nothing here describes what Garmin sends to the backend.

Change this file in the same PR as any change to the shapes, in either repository.

## Ground rules

- **The backend writes, the app reads.** The Firestore and Storage rules let no client write any of these documents or files.
- **Where:** Firestore `(default)` and a Cloud Storage bucket, both in the EU (ADR 0019). Callables run in `europe-west1`.
- **Units are in the field names.** Seconds, metres, watts, beats per minute and revolutions per minute, the units the app already uses for Intervals.icu data.
- **A missing field means unknown.** The app leaves out a value it doesn't have, and never shows a zero in its place.
- **The app ignores fields it doesn't know,** so the backend may add one without an app release. Renaming or retyping a field needs an app release first.
- **A malformed document counts as missing.** The app parses every document and treats one that fails as if it weren't there.
- **Health data:** Garmin Activities, Garmin Wellness and the processed files are read only under a current Health Data Consent, and only while the connection document says `connected`. The connection document and the feature switch hold no health data and are read without it.

## Feature switch

`config/garminConnection`, readable by any signed-in athlete.

| Field     | Type    | Meaning                                                                    |
| --------- | ------- | -------------------------------------------------------------------------- |
| `enabled` | boolean | `true` shows the connect entry points. Missing, malformed or `false`: off. |

While it's off:

- the app hides every way to connect, and the Garmin row in Settings for an athlete who isn't connected;
- an athlete who is already connected keeps seeing their Garmin data and can still disconnect;
- `startGarminConnection` refuses to start, while `completeGarminConnection` still finishes an attempt that started before.

The owner turns it on in production only once the backend, rules, functions and website are live there (#641).

## Connection document

`users/{uid}/integrations/garmin`, readable by its owner.

| Field                | Type                | Meaning                                                                                                     |
| -------------------- | ------------------- | ----------------------------------------------------------------------------------------------------------- |
| `state`              | string              | `connected` or `endedInGarmin`. Any other value counts as no connection.                                    |
| `connectedAt`        | Firestore Timestamp | When the athlete connected. Required while `connected`. The app shows its local date as "Połączono {date}". |
| `partialPermissions` | boolean, optional   | `true` while the athlete has turned off some data types in Garmin Connect. Missing means `false`.           |
| `lastError`          | string, optional    | A short code for the last failure on the backend's side. The app doesn't show it.                           |

- **No document:** the athlete has never connected, or the connection has ended and its data is gone.
- **`connected`:** Garmin sends data, and the backend stores it.
- **`endedInGarmin`:** the athlete removed BH Cycling in Garmin Connect. The backend has deleted all Garmin data and keeps only `{ state: 'endedInGarmin' }`, so Settings can say so and offer to connect again. Connecting again overwrites it.

## Garmin Activities

`users/{uid}/garminActivities/{garminActivityId}`, readable by its owner. One document per Activity the Garmin Connection delivered. The document id is the id Garmin Connect gives the activity, as a decimal string.

| Field                 | Type             | Meaning                                                                                                                                                                                                                       |
| --------------------- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `startDate`           | string           | Start as a UTC instant in ISO 8601, `2026-12-26T07:30:00Z`.                                                                                                                                                                   |
| `startDateLocal`      | string           | Start in local time where the activity began, with no offset, `2026-12-26T08:30:00`. The format of Intervals.icu's `start_date_local`. Range reads query this field.                                                          |
| `sport`               | string           | An Intervals.icu activity type, such as `Ride`, `VirtualRide`, `GravelRide`, `MountainBikeRide` or `Run`, so the app shows its icon and label. `Other` when the backend can't map it, which the app shows as a generic sport. |
| `name`                | string           | The activity's name.                                                                                                                                                                                                          |
| `deviceName`          | string, optional | The recording device as named in Garmin Connect, such as `Garmin Edge 540`, or `Garmin` when the device model isn't known. Feeds the Garmin Attribution device line.                                                          |
| `elapsedTimeSeconds`  | number, optional | Start to finish, pauses included.                                                                                                                                                                                             |
| `movingTimeSeconds`   | number, optional | Time in motion.                                                                                                                                                                                                               |
| `distanceMeters`      | number, optional |                                                                                                                                                                                                                               |
| `elevationGainMeters` | number, optional |                                                                                                                                                                                                                               |
| `averagePowerWatts`   | number, optional |                                                                                                                                                                                                                               |
| `maxPowerWatts`       | number, optional |                                                                                                                                                                                                                               |
| `averageHeartRateBpm` | number, optional |                                                                                                                                                                                                                               |
| `maxHeartRateBpm`     | number, optional |                                                                                                                                                                                                                               |
| `averageCadenceRpm`   | number, optional |                                                                                                                                                                                                                               |
| `streamsPath`         | string, optional | Cloud Storage path of the streams file. Missing when the activity has no samples.                                                                                                                                             |
| `routePath`           | string, optional | Cloud Storage path of the Route file. Missing when the activity has no GPS track, such as an indoor ride.                                                                                                                     |

Values only Intervals.icu computes, such as load, intensity, zones and detected intervals, aren't part of the contract. The app leaves them empty for a Garmin Activity.

The app shows a Garmin Activity only when it matches a Withheld Activity (#534, #638). The match runs at read time, and nothing about it is stored.

## Processed files

Under `users/{uid}/garminActivities/{garminActivityId}/` in the Cloud Storage bucket, readable by their owner. Plain JSON, UTF-8, `Content-Type: application/json`. The app never reads a raw FIT file.

How the app reads them (#639):

- It downloads a file only while a screen shows it, under a current Health Data Consent and while Garmin is connected, through the Storage SDK as the signed-in athlete, so the Storage rules check every download. It never asks for a download URL, which would carry a token that skips the rules.
- Each download goes to a file of its own in the app's cache directory. The app reads it and deletes it straight away, also when the download fails, the file doesn't parse or the screen leaves first, which cancels the download.
- It keeps the parsed file in memory only while a screen shows it, and drops it when the consent is withdrawn or the Garmin Connection ends.
- It downloads only a path under `users/{uid}/garminActivities/{garminActivityId}/` for the signed-in athlete. Any other path, a missing file, a download the rules refuse and a file that doesn't parse all count as a failed download, which the athlete can retry.
- Today it reads `route.json` only. Activity Details draws the Activity Profile from Intervals.icu's detected intervals, which a Garmin Activity doesn't have, so nothing reads `streams.json` yet.

### Streams: `streams.json`

An array of streams in the shape Intervals.icu's `GET /api/v1/activity/{id}/streams` returns, with only `type` and `data`:

```json
[
  { "type": "time", "data": [0, 1, 2, 3] },
  { "type": "watts", "data": [182, 190, null, 205] },
  { "type": "heartrate", "data": [128, 129, 129, 131] }
]
```

| `type`      | Unit                                          |
| ----------- | --------------------------------------------- |
| `time`      | seconds since the start, the first value is 0 |
| `watts`     | watts                                         |
| `heartrate` | beats per minute                              |
| `cadence`   | revolutions per minute                        |
| `altitude`  | metres                                        |
| `distance`  | metres since the start                        |

- `time` is always present. Every other `data` array has the same length and is aligned with it by index.
- `null` marks a sample with no value. A stream the activity didn't record is left out.
- GPS isn't a stream here. It's in the Route file.

### Route: `route.json`

The shape of Intervals.icu's `GET /api/v1/activity/{id}/map`, which the app already turns into a Route with `toRoute` in `lib/route.ts`:

```json
{
  "latlngs": [
    [52.2297, 21.0122],
    [52.2301, 21.0131]
  ],
  "bounds": [
    [52.2297, 21.0122],
    [52.2301, 21.0131]
  ]
}
```

- `latlngs`: `[latitude, longitude]` pairs in decimal degrees (WGS 84), in recording order. A `null` pair marks a gap.
- `bounds`: `[[minLatitude, minLongitude], [maxLatitude, maxLongitude]]`.

## Garmin Wellness

`users/{uid}/garminWellness/{date}`, readable by its owner. The document id is the athlete's local date, `YYYY-MM-DD`, that the values belong to: the day the night's sleep ended on. Range reads query the document id.

| Field                 | Type             | Meaning                                         |
| --------------------- | ---------------- | ----------------------------------------------- |
| `sleepSeconds`        | number, optional | Time asleep that night.                         |
| `hrvMilliseconds`     | number, optional | The night's HRV, shown where the app shows HRV. |
| `restingHeartRateBpm` | number, optional | Resting heart rate for the day.                 |

Each value fills a day only where Intervals.icu has none (#640). An HRV of either kind from Intervals.icu, rMSSD or SDNN, counts as the day's HRV, so `hrvMilliseconds` fills only a day with neither, and shows where the app shows rMSSD. Weight from Garmin isn't stored.

## Callables

Firebase callables in `europe-west1`. Each needs an athlete signed in with a verified email, and refuses a session that has ended with `unauthenticated`: when `users/{uid}/security/endedSessions` exists, the ID token's `auth_time` must be greater than its `endedAtSeconds` (ADR 0028). No error message or detail quotes the data a call took.

`startGarminConnection` and `completeGarminConnection` share these error codes:

| Error code          | When                                     |
| ------------------- | ---------------------------------------- |
| `unauthenticated`   | Not signed in, or the session has ended. |
| `permission-denied` | The email isn't verified.                |
| `internal`          | Anything else failed on the backend.     |

### `startGarminConnection`

Takes `{ returnTo: 'production' | 'staging' | 'dev' }`, the environment of the app that calls it. Returns `{ authorizationUrl: string }`, Garmin's sign-in page for this athlete, and starts an attempt. The app opens it in the system browser.

| Error code            | When                                                                                         |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `invalid-argument`    | `returnTo` is unknown, or names an app this environment doesn't serve.                       |
| `failed-precondition` | Intervals.icu isn't connected, there's no current Health Data Consent, or the switch is off. |
| `resource-exhausted`  | The user cap is reached. The app shows it as `capReached`.                                   |

### The return

All our apps share the return address `https://bh-cycling.web.app/oauth/garmin` (ADR 0030). When the athlete finishes on Garmin's page, the browser comes back to it with the attempt's `state`, and with a one-time `code` unless the athlete declined. The state is `{returnTo}.{secret}`: the `returnTo` the attempt started with, a dot, and 43 characters of `A-Z`, `a-z`, `0-9`, `_` and `-`.

- **iOS:** the sign-in session takes the address before the page loads.
- **Android:** the page, `website/oauth/garmin.html`, opens the app that `returnTo` names by its package name, at `blackhorsecyclingapp://oauth/garmin?code={code}&state={state}`, and shows a button that does the same. It passes on only the state and the code, the code exactly as it arrived, and leaves out `code` when none came back. With a state in any other format, and outside Android, it opens no app and asks the athlete to go back to the app and connect again.

The app reads the state and the code from the address and passes them to `completeGarminConnection`. The code exchange happens only on the backend, and Garmin tokens never reach the app.

### `completeGarminConnection`

Takes `{ state: string, code?: string }`, as the return address carried them, with `code` left out when none came back. Returns `{ result }` with one of these values. The app treats any other answer as an error.

- `connected`: the athlete is connected, and the connection document says `connected`.
- `denied`: the athlete didn't allow the connection on Garmin's page.
- `capReached`: the user cap was reached before the attempt finished.

An attempt works once, and only for the athlete who started it. So a sign-in address sent to someone else can't bring that person's Garmin data into the sender's account. The switch isn't checked again, so an attempt that started before the owner turned it off still finishes.

| Error code            | When                                                                                                                                        |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `invalid-argument`    | The attempt is unknown, used, expired or someone else's, or the data is malformed.                                                          |
| `failed-precondition` | The athlete's connection to another Garmin account is still open, Intervals.icu isn't connected, or there's no current Health Data Consent. |
| `unavailable`         | A temporary failure. The athlete can connect again.                                                                                         |

### `disconnectGarmin`

Takes no data and returns `{}`. Ends the backend's access to the athlete's Garmin data and deletes everything listed here for the athlete: the connection document, Garmin Activities, Garmin Wellness and the processed files. Succeeds when nothing is connected, and works while the switch is off.

## When the athlete turns off health data

When the athlete turns off health data in Garmin Connect but keeps the connection, the backend deletes every Garmin Wellness document. Garmin Activities and their processed files stay. The connection document stays `connected`, with `partialPermissions: true`.

## When the connection ends

All Garmin data is deleted, Firestore and Storage, and the connection document with it, when the athlete:

- taps "Rozłącz": the app calls `disconnectGarmin`;
- withdraws Health Data Consent, disconnects Intervals.icu or deletes their account: each of these deletes `users/{uid}/consents/healthData`, and the backend ends the Garmin Connection whenever that record disappears. The app doesn't call `disconnectGarmin` for them;
- removes BH Cycling in Garmin Connect: the backend deletes the data and leaves `{ state: 'endedInGarmin' }`.

When an athlete says that their account's password isn't theirs (ADR 0028), the consent record stays with `consentVersion: 0`, so the Garmin Connection and its data stay too. The app shows the data again once the athlete renews the consent.

Losing access to Intervals.icu (a 401) isn't a disconnect, so the consent record and the Garmin Connection stay.

Firestore keeps the documents its listeners read in a cache on the phone. So the app also clears that cache, at its next launch before it first uses Firestore, once Garmin data may have reached it and the athlete signs out, withdraws the consent, disconnects either service, or the app sees the Garmin Connection end. A clear that fails or takes longer than a few seconds never holds the launch, and runs again at the next one. The cache stays while the Garmin Connection does, because an offline launch relies on the cached Intervals.icu connection.

## Rules

Firestore (`firestore.rules`):

- `users/{uid}/integrations/garmin`, `users/{uid}/garminActivities/{id}` and `users/{uid}/garminWellness/{date}`: the owner reads with a verified email and an open session, no client writes.
- `config/garminConnection`: any signed-in athlete reads, no client writes.

Storage: the owner reads `users/{uid}/garminActivities/**` under the same conditions, no client writes (#639).
