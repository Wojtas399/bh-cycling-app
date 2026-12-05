# Research: where Fitness, Fatigue and Form come from once Garmin data is withheld

Answers issue #536, a research ticket under map #526 ("Map: Withheld Garmin data"). Researched 2026-12-05.

The question: once Intervals.icu withholds Garmin data from its API, does `GET /athlete/{id}/wellness` still return Fitness and Fatigue (`ctl`/`atl`) that count the withheld Activities' load? Or must BH Cycling compute them from its own Garmin Connection data?

Builds on `docs/research/intervals-withheld-data.md` (#527, branch `research/intervals-withheld-data`) and `docs/research/garmin-developer-program.md` (#528, branch `research/garmin-developer-program`). Facts settled there are not repeated.

**C** = confirmed by a primary source (the OpenAPI spec, the API terms, an Intervals.icu page, or a post by the developer `david`). **I** = inferred, or reported by users only. **U** = unknown: no source settles it. No authenticated calls were made. We have no Intervals.icu credentials.

## Short answer

- **Nothing official says yet** whether `ctl`/`atl` will keep counting Garmin load. The developer's last word on derived values is still "Probably/maybe but none of this has been finalised yet" ([609 #890][p890]). A direct question about derived values ([#903][p903]) got an answer on wellness and workouts only ([#905][p905]). The Garmin stub has no date, and the details are "to be negotiated before April 2027" ([#908][p908]). **C**
- **For Strava today, the evidence says the aggregates still count the hidden Activities.** Intervals.icu's own MCP connector page says of a Strava Activity: "Your assistant sees only that it exists, and totals count it, as for your own" ([Connector]). When the Strava block began, the developer said friends' fitness summary pages "will still work" ([79940 #27][s27]). The wellness endpoint's spec says nothing about Strava, while every per-Activity endpoint does. **C** for each statement. Applying them to `ctl`/`atl` on the public API is **I**.
- **Likely outcome for Garmin: the same as Strava.** The developer keeps saying Garmin will become "a stub like Strava" ([#870][p870], [#908][p908]). If so, `ctl`/`atl` most likely keep counting Garmin load, and BH Cycling does not need to compute them. **I**, medium confidence.
- **The risk sits in the terms.** The new API terms say "Strava-derived data is excluded from the public API". They also say a restriction attaches to a derived output when it lawfully applies, and that transforming data does not remove it ([TERMS] Sch. 1 item 5, clause 2.6). Garmin's brand guidelines already treat Fitness/Fatigue/Form computed from Garmin data as Garmin data that needs attribution (`garmin-developer-program.md`). So Garmin could ask for derived values to go too. **C** for the text, **I** for how it applies.
- **Computing them ourselves is a poor fallback.** We would need Intervals.icu's per-Activity load for the Garmin rides, which the stub will not carry, and about 6 weeks of history (more, to converge), which Business Starter does not give. The result would also not match the Intervals.icu website. See §4.
- **Live check needed:** compare `/wellness` `ctl`/`atl`/`ctlLoad` with the website on an account that has Strava-only Activities. The checklist is in §5. It settles the Strava case today, and later the Garmin case, in about 15 minutes.

## Sources

| Tag             | Source                                                                                                                                               | Trust                                          |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| **[SPEC]**      | Intervals.icu OpenAPI spec `v1.0.0`, <https://intervals.icu/api/v1/docs> (Swagger UI: <https://intervals.icu/api-docs.html>). Fetched 2026-12-05.    | Primary                                        |
| **[TERMS]**     | "API Terms and Developer Guidelines", <https://www.intervals.icu/api-terms/>, effective 2026-12-31. Fetched 2026-12-05.                              | Primary                                        |
| **[D-609]**     | "API access to Intervals.icu", <https://forum.intervals.icu/t/api-access-to-intervals-icu/609>. Read up to #916 (2026-12-05).                        | Primary for posts by `david`, others are users |
| **[Connector]** | "Intervals.icu MCP Connector", <https://www.intervals.icu/connector/>. Intervals.icu's own page for its official AI connector. Fetched 2026-12-05.   | Primary (Intervals.icu product page)           |
| **[S-79940]**   | "Strava Privacy Update Nov'24", <https://forum.intervals.icu/t/strava-privacy-update-nov24/79940>. The developer's announcement of the Strava block. | Primary for posts by `david`                   |
| **[F]**         | Other forum threads, linked where used.                                                                                                              | Users, so **I**                                |
| **[PRIOR]**     | `intervals-withheld-data.md` (#527), `garmin-developer-program.md` (#528), `fitness-fatigue-form-api.md` (#243)                                      | Our own notes                                  |

## 1. How BH Cycling gets Fitness, Fatigue and Form today

- The Fitness screen and the Home card read `GET /athlete/{id}/wellness` with `fields=id,ctl,atl,ctlLoad` over a one-year window ending today (`lib/fitness.ts`: `FITNESS_FIELDS`, `FITNESS_HISTORY_DAYS`, `fitnessHistoryWindow`). The projection reads the same endpoint with future dates (`IntervalsProjectedRangeParams` in `lib/intervalsApi.ts`).
- `toFitnessValues` rounds `ctl` and `atl` and derives Form as `fitness - fatigue`. BH Cycling computes nothing else. Load per day is `ctlLoad`.
- So the whole feature rests on one question: what the wellness record's `ctl`, `atl` and `ctlLoad` contain. Per-Activity values (`icu_training_load`, `icu_ctl`, `icu_atl`) are not used.

## 2. What the sources say about Strava today

**The spec flags Strava only on per-Activity endpoints.** Strava is named on `GET /activity/{id}`, `GET /athlete/{id}/activities`, `/activities-around`, `/activities/{ids}`, the file and FIT/GPX downloads, `download-fit-files` ("Strava activities are not included") and `PUT /activity/{id}`. [SPEC] **C** None of the aggregate endpoints mentions Strava: `/wellness{ext}`, `/wellness/{date}`, `/athlete-summary{ext}`, `/power-curves{ext}`, `/fitness-model-events`. The `Wellness` schema's `ctl`, `atl`, `ctlLoad`, `atlLoad` and `rampRate` are bare floats with no description. [SPEC] **C** Silence is not proof. It does fit a reading where these values are not filtered. **I**

**Intervals.icu's own connector counts Strava Activities in totals.** Its page says, under "What your assistant never gets about an athlete": "The details and recordings of an activity that came in from Strava. Your assistant sees only that it exists, and totals count it, as for your own." It also shows "Load, time and how your fitness moved, in Intervals.icu's own figures" ([Connector]). **C** This is the strongest source found. It shows that Intervals.icu treats aggregates that include Strava load as fine to pass on, even to AI tools, which Strava's terms single out. Two limits: the page says "totals", not "Fitness", and the connector is Intervals.icu's own product. It is an OAuth app ("Disconnect any time in Intervals.icu Settings, under connected apps"), but we do not know that it reads the same public endpoints we do. **I**

**Follower pages kept Strava-derived fitness.** At the start of the block, a user asked whether they could still see friends' fitness summary pages, if not their Strava workouts. The developer: "Yes that will still work." ([79940 #27][s27], 2024-11-17) **C** That is the follower view in the web app, not the API. It shows the developer reads Strava's rule as covering Activities, not the fitness built from them. **I**

**Users of apps that show `ctl`/`atl` do not report a gap.** Apps built on `/wellness` (Garmin Connect widget, [F 14804 #295](https://forum.intervals.icu/t/garmin-connect-widget/14804/295); Intervals Companion, [F 92334](https://forum.intervals.icu/t/a-new-intervals-companion-app-with-widgets/92334)) have many Strava users. Their complaints are about missing Activities. One Strava user wrote "all my vitals have synced just not my activities" ([F 92334 #40](https://forum.intervals.icu/t/a-new-intervals-companion-app-with-widgets/92334/40)). No post was found reporting `ctl`/`atl` via the API lower than on the website. **I** (absence of reports, weak)

**What argues the other way.**

- [TERMS] Schedule 1 item 5: "As at November 2026, Strava-derived data is excluded from the public API". "Strava-derived" could include load computed from Strava streams. **C** for the text, **U** for whether it means `ctl`.
- [TERMS] 2.6: "A restriction applies to a derived output only to the extent that it lawfully attaches to that output; the mere fact that data has been transformed does not, of itself, remove an applicable restriction." **C** This leaves it to each source's terms, case by case.
- A user summary of the Strava stub ([F 133300 #4](https://forum.intervals.icu/t/coaching-company-with-500-cyclists-long-term-api-availability/133300/4)): "none of the values Intervals computes for it, such as load or compliance". That is about the stub's own fields, which is right, not about `ctl` on the wellness record. **I**
- [D-609 #903][p903] asked the developer directly whether Strava-origin values are excluded "across /activities, /activity/{id}/streams, /wellness and the derived fields". [#905][p905] answered only the wellness-fields and workout-push parts. **C** The derived-values part is still open.

**Reading.** Today `ctl`/`atl` on `/wellness` most likely count Strava load. Removing it would need a second fitness series computed without Strava, and no source mentions one. The connector page and #27 point the same way. **I**, medium-high confidence. Only the live check in §5 makes it **C**.

## 3. What is known about Garmin

| Date       | Post         | Statement                                                                                                                                                                                                                             |
| ---------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-10-09 | [#757][p757] | User asks: "Derived values (eFTP, fitness/fatigue, thresholds) computed from Garmin activities — still available?" No direct answer.                                                                                                  |
| 2026-10-12 | [#816][p816] | Developer's guess at scope: "Probably all of those" (Activities, fields, FIT files, streams, wellness). Derived values not named.                                                                                                     |
| 2026-10-22 | [#870][p870] | "We hope to be able to return a stub with the Garmin ID, like we do for Strava".                                                                                                                                                      |
| 2026-10-26 | [#890][p890] | On "end points that feed off the raw Garmin data that are the result of calculations": "Probably/maybe but none of this has been finalised yet."                                                                                      |
| 2026-10-26 | [#892][p892] | User: apps would have to "pull 6 weeks of activities to recalculate them every time we need fatigue or fitness".                                                                                                                      |
| 2026-11-17 | [#903][p903] | User asks about wellness, per-field origin of derived values, and workout push.                                                                                                                                                       |
| 2026-12-02 | [#905][p905] | Developer: "Wellness: Maybe. We will certainly aim for that. If not then we will need to implement some per-field origin." Workout push: "hopeful". Derived values: no answer.                                                        |
| 2026-12-02 | [#908][p908] | "Yes probably a stub like Strava. I do not have any dates yet but there will be some lead time. There are a lot of questions to resolve, where does Garmin data end and our data start etc.. All to be negotiated before April 2027." |

All **C**.

**Reading of #908.** "Where does Garmin data end and our data start" is exactly the `ctl`/`atl` question: Fitness is Intervals.icu's own model, fed by Garmin load. The developer frames it as open and to be negotiated with Garmin. **I** "A stub like Strava" plus §2 suggests the Strava pattern (Activity hidden, aggregates kept) is his starting point. **I**

**Reading of #905.** "Maybe … we will certainly aim for that" refers to Garmin wellness fields (HRV, sleep, resting HR). The fallback, "per-field origin", means Intervals.icu would rather mark values than blank them. If the same attitude holds for `ctl`/`atl`, the likely outcomes are "kept" or "kept with an origin marker", not "silently lowered". **I**

**The Garmin side.** Garmin's brand guidelines (summarised in `garmin-developer-program.md` §5) require a "Garmin [device model]" attribution on screens "derived from" Garmin data, Fitness/Fatigue/Form included. So Garmin counts derived values as its data. That cuts both ways: Garmin might let Intervals.icu pass them on with attribution (the current terms say Garmin data is "subject to attribution requirements"), or ask Intervals.icu to drop them. **I**

**The three possible outcomes for `/wellness`:**

| Outcome                                                              | Likelihood        | What BH Cycling does                                                                                                              |
| -------------------------------------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| A. `ctl`/`atl`/`ctlLoad` keep counting Garmin load (Strava pattern)  | Most likely **I** | Nothing for the numbers. Garmin attribution on the Fitness screen and card, per the terms (11.2) and Garmin's guidelines.         |
| B. `ctl`/`atl` are recomputed without Garmin load                    | Possible **I**    | Values drop sharply for Garmin users, with no marker. We would have to detect it (§5) and compute our own (§4).                   |
| C. `ctl`/`atl` are blanked or marked when any Garmin load is in them | Possible **I**    | `toFitnessValues` already returns `null` for a missing value, so the screen shows no data. We would have to compute our own (§4). |

## 4. What computing them ourselves would take

If outcome B or C happens, BH Cycling must build `ctl`/`atl` from Garmin Connection data plus the non-Garmin Activities still in Intervals.icu.

- **Per-Activity load.** Intervals.icu's load depends on its own settings: FTP, power or HR or pace load model, per-sport Fitness %/Fatigue % (`ctlFactor`, `atlFactor`), and its own power load formula. The Garmin stub will not carry `icu_training_load` (the Strava stub does not, `intervals-withheld-data.md` §1). So we would compute load from Garmin's FIT file ourselves, with our own copy of those rules. **I**
- **History.** `ctl` uses a 42-day time constant by default (athletes can change it). An exponentially weighted average needs about 6 weeks to be roughly right and several months to match a long-running series. Business Starter gives "Historical Data: Not included", and backfill is Enterprise only (`garmin-developer-program.md` §1). **C** for Starter, **I** for the convergence figure. A new Garmin user would see a Fitness value that starts at zero and climbs for weeks.
- **A seed value.** The usual fix is to start from a known value. The last `ctl`/`atl` that Intervals.icu returned before the block could seed it, if we store it before the switch. **I**
- **Mixed sources.** Load from non-Garmin Activities still comes from Intervals.icu. Load from Garmin Activities would come from our parser. Duplicates (a Garmin ride also recorded by Zwift) are matched by Intervals.icu today. We would have to match them too. **I**
- **The numbers would not match the website.** The athlete would see one Fitness in BH Cycling and another in Intervals.icu. That breaks the rule in `fitness-fatigue-form-api.md` that BH Cycling shows Intervals.icu's own figures. **I**
- **Projection.** Future `ctl`/`atl` today come free from `/wellness` with future dates. We would also have to project ourselves, from planned workouts' load. **I**

This is a server-side model, not a small client change. It is only worth building if outcome B or C is announced.

## 5. Live checks (need a real account)

None of these could be run here. Each is a read-only call with an OAuth token (`WELLNESS:READ`, `ACTIVITY:READ`) or a personal API key (`Basic API_KEY:<key>`), with `{id}` = `0` for the key's own athlete.

**Check A: Strava today (settles §2).** Use an account where Strava is connected and some rides exist only from Strava (no direct Garmin/Wahoo copy). Any account will do; ideally one with a recent Strava-only ride and no other Activity that day.

1. Find a Strava-only day `D`: `GET /api/v1/athlete/0/activities?oldest=<D-30>&newest=<D>`. Pick an Activity with `source: "STRAVA"` and `_note` set, where no other Activity has the same `start_date_local` day.
2. `GET /api/v1/athlete/0/wellness?oldest=<D-1>&newest=<D+1>&fields=id,ctl,atl,ctlLoad,atlLoad,rampRate`.
3. Open the same days on the website's Fitness page (`/fitness`) and on the Activity in the calendar, and note Fitness, Fatigue and the ride's Load.
4. Compare:
   - `ctlLoad` on day `D` equals the Strava ride's Load on the website (scaled by the sport's Fitness %, if not 100) → Strava load **is** counted.
   - `ctlLoad` is `0` on `D`, and `ctl` on `D` is below `ctl` on `D-1` (pure decay) → Strava load is **not** counted.
   - `ctl`/`atl` on `D` and `D+1` equal the website's Fitness/Fatigue to the decimal shown → API and website use the same series.
5. Also note: `GET /api/v1/athlete/0/athlete-summary?start=<D-6>&end=<D>`. Compare `fitness`, `fatigue` and the week's totals with the website's week. This tests the "totals count it" statement on the public API.
6. Also note: `GET /api/v1/activity/<strava id>` returns the stub with HTTP 200, and its body has no `icu_training_load`, `icu_ctl`, `icu_atl`.

**Check B: Garmin, after the block (settles §3).** Repeat steps 1–4 on a Garmin-connected account once Intervals.icu announces the Garmin stub, using a day with a Garmin-only ride (`source: "GARMIN_CONNECT"` or a stub `_note` naming Garmin). Also look for any new field on the wellness record that marks origin (#905's "per-field origin"), for example by fetching `/wellness/{date}` without `fields`.

**Check C: drift watch (cheap, ongoing).** After the block, `ctl` for a Garmin user dropping by more than a few points in one day with no matching rest would be a sign of outcome B. A null `ctl` with non-null other wellness fields would be a sign of outcome C. Both can be detected from data the app already fetches. **I**

## 6. Open questions for the developer

If the forum is used, the precise question (thread 609, not yet asked in this form): "When Garmin Activities become stubs, will `ctl`, `atl` and `ctlLoad` on `/wellness` keep including their load, as they do for Strava stubs today?" The second clause assumes Check A comes back positive, so run Check A first.

[p757]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/757
[p816]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/816
[p870]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/870
[p890]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/890
[p892]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/892
[p903]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/903
[p905]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/905
[p908]: https://forum.intervals.icu/t/api-access-to-intervals-icu/609/908
[s27]: https://forum.intervals.icu/t/strava-privacy-update-nov24/79940/27
[Connector]: https://www.intervals.icu/connector/
