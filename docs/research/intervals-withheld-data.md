# Research: what Intervals.icu returns for withheld data

Answers issue #527, a research ticket under map #526 ("Map: Withheld Garmin data"). Researched 2026-12-01.

## Sources

| Tag         | Source                                                                                                                                                                       | Trust                                       |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| **[SPEC]**  | Intervals.icu OpenAPI 3.0.1 spec (`info.version` v1.0.0), JSON at <https://intervals.icu/api/v1/docs>, Swagger UI <https://intervals.icu/api-docs.html>. Fetched 2026-12-01. | Primary                                     |
| **[TERMS]** | "API Terms and Developer Guidelines", <https://www.intervals.icu/api-terms/>, effective 2026-12-31, announced 2026-12-01 ([forum 114087 #8][t114087-8]).                     | Primary                                     |
| **[D-609]** | David Tinker (Intervals.icu author), "API access to Intervals.icu", <https://forum.intervals.icu/t/api-access-to-intervals-icu/609>. Posts cited as `#n`. Read up to #904.   | Primary (developer)                         |
| **[F]**     | Other forum posts, linked where used. Posts by users, not by the developer.                                                                                                  | Secondary: a user reporting a live response |
| **[PRIOR]** | `docs/research/intervals-single-activity.md` (#158), `docs/research/strava-whoop-sources.md`, `docs/research/wellness-api.md`                                                | Our own notes, re-checked where cited       |

Confidence marks: **C** = confirmed by a primary source. **I** = inferred, or reported by a user, or not checked against a live response. No authenticated calls were made; we have no Intervals.icu credentials.

## Summary

- A Strava stub is `{id, icu_athlete_id, start_date_local, source: "STRAVA", _note: "STRAVA activities are not available via the API"}` and nothing else. **C** for the schema, **I** for the live body (users' captures, not ours).
- `source` already tells where an Activity came from. Garmin is `GARMIN_CONNECT` **C** (enum) / **I** (no live capture), Strava `STRAVA`, Zwift `ZWIFT`, Wahoo `WAHOO` **I** (user capture), manual FIT upload most likely `UPLOAD` **I**. `device_name` contains "garmin" for any Garmin-recorded Activity, including manual uploads. **C**
- Wellness has **no source field**. Intervals.icu itself cannot tell which values came from Garmin. **C**
- Whether Fitness, Fatigue, load, zone times and intervals survive for Garmin Activities is **undecided** ("Probably/maybe", #890). For Strava stubs, none of the per-Activity derived values come back today. **C**
- The block is **not live** and has **no date**. The latest developer word on Garmin is still #870/#878 (2026-10-22): a stub "like we do for Strava" with the Garmin id, which Garmin agreed to support. The new API terms (effective 2026-12-31) say an unavailable Activity "may be represented by a limited placeholder" and still treat Garmin data as needing only attribution "as at November 2026". **C**

---

## 1. The Strava stub today

**Spec.** Five endpoints return stubs: `GET /activity/{id}`, `GET /athlete/{id}/activities`, `GET /athlete/{id}/activities-around` ("An empty stub object is returned for Strava activities"), and `GET /athlete/{athleteId}/activities/{ids}` ("Strava activities are returned as empty stubs"). [SPEC] **C**

`GET /activity/{id}` is declared as `oneOf: Activity | ActivityWithIntervals | Hidden`. The `Hidden` schema is the stub: [SPEC] **C**

```json
{
  "id": "string",
  "icu_athlete_id": "string",
  "start_date_local": "string",
  "source": "STRAVA | UPLOAD | MANUAL | GARMIN_CONNECT | OAUTH_CLIENT | DROPBOX | POLAR | SUUNTO | COROS | WAHOO | ZWIFT | ZEPP | CONCEPT2 | HUAWEI",
  "_note": "string"
}
```

Note that `Hidden.source` uses the **same enum as `Activity.source`**, `GARMIN_CONNECT` included. The schema is ready for non-Strava stubs; whether a Garmin stub will use it is not announced. **I**

**Live body**, as captured by users (we have not seen one ourselves):

```json
{
  "id": "12847086233",
  "icu_athlete_id": "xxxxx",
  "start_date_local": "2024-11-07T18:53:20",
  "source": "STRAVA",
  "_note": "STRAVA activities are not available via the API"
}
```

[D-609 #498](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/498) (2024-12-14), same shape in [forum 38200 #6](https://forum.intervals.icu/t/sync-with-peloton/38200/6) (2025-01-06) and in our earlier check for #162 ([PRIOR] `strava-whoop-sources.md`). **I** (consistent user captures)

**Present:** `id`, `icu_athlete_id`, `start_date_local`, `source`, `_note`.

**Missing:** everything else: `name`, `type`, `moving_time`, `distance`, `paired_event_id`, `description`, `device_name`, `external_id`, `strava_id`, `icu_training_load`, `icu_zone_times`, `icu_intervals`, all metrics. A user summarising the stub: "id, start time, source and the note … nothing else, so also none of the values Intervals computes for it, such as load or compliance" ([forum 133300 #4](https://forum.intervals.icu/t/coaching-company-with-500-cyclists-long-term-api-availability/133300/4)). **I**

**Other Strava-stub behaviour** [SPEC] **C**: `PUT /activity/{id}` "Strava activities cannot be updated"; `/file`, `/fit-file`, `/gpx-file` not supported for Strava. Activity webhooks are not delivered for Strava activities ([cookbook](https://forum.intervals.icu/t/intervals-icu-api-integration-cookbook/80090)). **C**

**Stub id.** The Strava stub's `id` is numeric without the `i` prefix and is most likely the Strava activity id ([PRIOR] `strava-whoop-sources.md`). **I**

**Unverified:** HTTP status of a stub (200 is inferred from "is returned"); what `/activity/{id}/intervals` and `/streams` return for a stub.

## 2. Fields that tell the source of an Activity

`Activity` (and `ActivityWithIntervals`) has these [SPEC] **C**:

| Field                                  | Type / meaning                                                                                                                   |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `source`                               | enum `STRAVA, UPLOAD, MANUAL, GARMIN_CONNECT, OAUTH_CLIENT, DROPBOX, POLAR, SUUNTO, COROS, WAHOO, ZWIFT, ZEPP, CONCEPT2, HUAWEI` |
| `device_name`                          | "Device the activity was created on e.g. Garmin Edge 540" (description on the upload endpoint)                                   |
| `external_id`                          | "ID of the activity on the system it came from" (description on the upload endpoint)                                             |
| `oauth_client_id`, `oauth_client_name` | Set when an OAuth app pushed the Activity                                                                                        |
| `strava_id`                            | Set on a non-Strava Activity that was matched to a Strava copy                                                                   |
| `file_type`                            | Type of the original file                                                                                                        |

The developer's own rule for spotting Garmin data: "Please use the `device_name` field on activity to identify data from Garmin. That will contain (ignoring case) 'garmin' if the activity is from a Garmin device." Uploaded original Garmin FIT files get `device_name` from the file. ([forum 114087 #6][t114087-6], 2025-10-23) **C**

The new terms make this binding for attribution: "Where provided in the relevant API response, source flags and device-name information (including the indication of Garmin-originating activities) should be retained and used to satisfy any applicable attribution requirement" ([TERMS] 11.2). **C**

**Values per origin:**

| Origin                      | `source`            | `device_name`                                       | Other                                                                                                         | Confidence                                                                                                                                                                                                                                  |
| --------------------------- | ------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Garmin Connect sync         | `GARMIN_CONNECT`    | contains "Garmin", e.g. "Garmin Edge 540"           | `external_id` probably carries the Garmin activity id (UI once showed `garmin_push_9281502315`)               | Enum **C**; value on a live Garmin Activity **I**; `device_name` **C** ([114087 #6][t114087-6]); `external_id` **I**, from a [2022 UI screenshot report](https://forum.intervals.icu/t/power-meter-battery-info/16686/7), format unverified |
| Strava                      | `STRAVA`            | absent (stub)                                       | only the stub fields                                                                                          | **C** schema, **I** live                                                                                                                                                                                                                    |
| Manual FIT upload (web)     | `UPLOAD` (probably) | from the FIT file, so a Garmin FIT gives "Garmin …" | —                                                                                                             | `UPLOAD` **I** (enum name only, no capture found); `device_name` **C** ([114087 #6][t114087-6])                                                                                                                                             |
| File pushed by an OAuth app | `OAUTH_CLIENT`      | from file or the `device_name` param                | `oauth_client_id`, `oauth_client_name` (e.g. 56 / `ROUVY`, 60 / `MyWhoosh`), `external_id` = the app's own id | **I** ([forum 112297 #2](https://forum.intervals.icu/t/mywhoosh-rouvy-and-hammerhead-activity-source-identifier-values/112297/2)); params **C** [SPEC]                                                                                      |
| Zwift                       | `ZWIFT`             | not checked                                         | —                                                                                                             | **I** (enum + users syncing Zwift by source, [forum 113409](https://forum.intervals.icu/t/best-way-to-sync-data-collected-from-wahoo/113409/4))                                                                                             |
| Wahoo                       | `WAHOO`             | not checked                                         | `oauth_client_id: null`, `oauth_client_name: null`                                                            | **I** ([forum 113409 #5](https://forum.intervals.icu/t/best-way-to-sync-data-collected-from-wahoo/113409/5))                                                                                                                                |
| Manually entered (no file)  | `MANUAL`            | none                                                | —                                                                                                             | **I** (enum name)                                                                                                                                                                                                                           |

Key point for #526: **`source` separates "came through the Garmin API" (`GARMIN_CONNECT`, likely withheld) from "Garmin device, uploaded by the athlete" (`UPLOAD`/`OAUTH_CLIENT` with a Garmin `device_name`, likely kept).** The developer says the block "only applies to data received from the Garmin API" ([#816](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/816)). So `device_name` alone is the wrong test for "withheld"; it is the right test for Garmin attribution. **I**

For our code: `lib/stravaActivity.ts` treats any Activity without `name` and `type` as Strava. Every Strava stub has `source: "STRAVA"`, so checking `source` (with the missing-`type` rule as a fallback) would tell a Garmin stub apart, **if** a Garmin stub carries `source: "GARMIN_CONNECT"`. That is not announced. **I**

## 3. Wellness and Garmin

**Which fields Garmin can fill.** The `Wellness` schema has `restingHR`, `hrv`, `hrvSDNN`, `sleepSecs`, `sleepScore`, `sleepQuality`, `avgSleepingHR`, `readiness`, `weight`, `bodyFat`, `spO2`, `respiration`, `steps`, `stress`, `vo2max`, among others [SPEC] **C**. Garmin's daily push fills sleep (`sleepSecs`, `sleepScore`), `hrv`, `restingHR`, `steps`, `stress` and similar; per vendor details and caveats are in [PRIOR] `wellness-api.md` §4–5. **I** Whether Garmin fills `readiness` (Training Readiness) is not documented. **I**

**Source of a value.** The `Wellness` schema has **no source or origin field** at all [SPEC] **C**. The developer: "Yes the wellness stuff is hard to deal with. On the /fitness page and in other similar places, Intervals.icu just has a note 'Charts may include data from Garmin devices' regardless of the source of the data. It is very tricky to try figure out if there is any Garmin data there or not." ([forum 114087 #4][t114087-4], 2025-10-23) **C**

So if Garmin wellness is withheld, there is no per-field marker to read today; a withheld value and "no data" may look the same. **I**

**Will it be withheld?** Undecided. "Not sure what is going to happen with wellness data and uploading workouts yet" ([#883](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/883), 2026-10-24) **C**. Earlier the developer speculated the block covers "Probably all of those" (activities, fields, FIT files, streams, wellness) ([#816](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/816)) **C**. A developer asked again on 2026-11-17 about wellness and per-field origin ([#903](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/903)); it has no answer as of 2026-12-01.

## 4. Derived values of a Garmin Activity

| Value                                           | Today (Strava stub as the model)                                                                                                                                                   | Announced for Garmin                                                                                                                       |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Per-Activity load, zone times, intervals        | Absent from the stub **C** (schema) / **I** (live)                                                                                                                                 | "Probably/maybe but none of this has been finalised yet" ([#890](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/890)) **C** |
| Fitness / Fatigue (`ctl`, `atl` on `/wellness`) | Unknown whether Strava-derived load is excluded from `ctl`/`atl` via the API; asked in [#903](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/903), unanswered **I** | Undecided; user Q in [#757](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/757) not answered on this point **C**            |
| eFTP, thresholds                                | Unknown                                                                                                                                                                            | Undecided (same #757 / #890) **C**                                                                                                         |

A user's reading: if derived values go, apps would have to "pull 6 weeks of activities to recalculate them every time we need fatigue or fitness" ([#892](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/892)). **I** (user opinion)

Side note, already live: since late September 2026 Garmin strips its own metrics (Training Effect, VO2max, etc.) and undocumented fields from the FIT files it sends to partners ([forum 133300 #4](https://forum.intervals.icu/t/coaching-company-with-500-cyclists-long-term-api-availability/133300/4), [forum 130701 #83](https://forum.intervals.icu/t/working-on-advanced-running-metrics-gct-vertical-oscillation-vertical-ratio-step-length-help-us-cover-more-devices-before-we-ship-it/130701/83)). **I**

## 5. Latest word on the Garmin block

Timeline of developer statements ([D-609] unless noted). All **C**.

| Date       | Post                                                                                                                    | What it says                                                                                                                                                                                                     |
| ---------- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-09 | [#752](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/752)                                               | "It is likely that we will have to block access to Garmin data via the API soon."                                                                                                                                |
| 2026-10-09 | [#759](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/759)                                               | Manually uploaded FIT files from a Garmin: "These are likely ok."                                                                                                                                                |
| 2026-10-12 | [#816](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/816)                                               | Speculation: probably all data kinds; historical data too, "anything that came in via the Garmin API"; "only applies to data received from the Garmin API"; Suunto, COROS, Polar, Oura stay accessible; no date. |
| 2026-10-14 | [#829](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/829)                                               | Requirements "are not new"; tied to reopening the Garmin Connect Developer Program.                                                                                                                              |
| 2026-10-21 | [#845](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/845)                                               | Garmin Connect Developer Program live: free personal API key; Business Starter for apps, free.                                                                                                                   |
| 2026-10-22 | [#870](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/870)                                               | Garmin data via the API will likely be like Strava's: "We hope to be able to return a stub with the Garmin ID, like we do for Strava … over the next weeks or months."                                           |
| 2026-10-22 | [#878](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/878)                                               | "Garmin understands the need for intervals users to match IDs and they are going to work with us to make sure that the use-case is covered."                                                                     |
| 2026-10-24 | [#883](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/883)                                               | Bridge apps: "You need to get your own connection to Garmin to get activity data." Wellness and workout upload unknown.                                                                                          |
| 2026-10-26 | [#890](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/890)                                               | Derived endpoints: "Probably/maybe but none of this has been finalised yet."                                                                                                                                     |
| 2026-10-28 | [forum 133300 #5](https://forum.intervals.icu/t/coaching-company-with-500-cyclists-long-term-api-availability/133300/5) | Confirms users' points about platforms locking down data.                                                                                                                                                        |
| 2026-11-10 | [forum 133512 #9](https://forum.intervals.icu/t/garmin-connect-isnt-connecting/133512/9)                                | Garmin activity and wellness sync into Intervals.icu still working normally.                                                                                                                                     |
| 2026-11-12 | [#899](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/899)                                               | Unrelated to Garmin: apps can now access coached/followed athletes' data.                                                                                                                                        |
| 2026-12-01 | [forum 114087 #8][t114087-8]                                                                                            | New API terms published (see below).                                                                                                                                                                             |

**Not live yet.** As of 2026-12-01: no developer post announces the block, no date is given, and a developer integrating directly with Garmin asked on 2026-11-15 "when Intervals will stop providing the Garmin data" ([#902](https://forum.intervals.icu/t/api-access-to-intervals-icu/609/902)). Last post in thread 609 is #904 (2026-11-18). A forum search for Garmin posts by the developer after 2026-10-28 found nothing about the block. **C** for absence of an announcement on the forum; **I** that the API is unchanged (we cannot call it).

**The spec (2026-12-01) is unchanged on this point.** Stub descriptions still say "Strava activities" only; the word "Garmin" appears only in workout-export parameters. **C**

**New API terms** ([TERMS], effective 2026-12-31) **C**:

- Schedule 1, item 5: "Some data may be excluded from onward API export entirely, and other source data may carry attribution or usage requirements. Where supplied, use source and device metadata to identify the origin of activities … An unavailable activity may be represented by a limited placeholder rather than by the underlying activity data. … As at November 2026, Strava-derived data is excluded from the public API and Garmin-sourced data is subject to attribution requirements where applicable; check current notices because these arrangements may change."
- Clause 11.2: source flags and device names, "including the indication of Garmin-originating activities", "should be retained and used to satisfy any applicable attribution requirement".

Reading: the terms generalise the "limited placeholder" (stub) beyond Strava, and set **attribution** as Garmin's current status, not exclusion. They are a legal frame, not a schema; they do not say which fields a Garmin placeholder will carry. **I**

**Stub shape and Garmin id:** not published. The only statements are "a stub with the Garmin ID, like we do for Strava" (#870) and Garmin's agreement to cover ID matching (#878). Whether the Garmin id comes as the stub's `id`, as `external_id`, or as a new field is **unknown**. The `Hidden` schema has no field for it today, unless `id` itself is the Garmin id, as it appears to be for Strava. **I**

**Changelog.** Intervals.icu has no separate API changelog; changes are announced on the forum (thread 609 and the "New Features" category). Nothing Garmin-related there beyond the above. **I**

## Open, to re-check when Intervals.icu announces the block

- The live body of a Garmin stub: `source` value, where the Garmin id sits, whether `device_name` is kept.
- Whether Garmin wellness fields are nulled, dropped, or kept; whether a marker is added.
- Whether `ctl`/`atl`/load/zone times/intervals of Garmin Activities stay in the API.
- Status code and body of `/activity/{id}/intervals` and `/streams` for any stub.

[t114087-4]: https://forum.intervals.icu/t/intervals-icu-api-terms-and-conditions/114087/4
[t114087-6]: https://forum.intervals.icu/t/intervals-icu-api-terms-and-conditions/114087/6
[t114087-8]: https://forum.intervals.icu/t/intervals-icu-api-terms-and-conditions/114087/8
