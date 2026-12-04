# Official routes for Garmin data, other than Business Starter

Research for map #526 ("Withheld Garmin data"). It builds on [garmin-developer-program.md](https://github.com/Wojtas399/bh-cycling-app/blob/research/garmin-developer-program/docs/research/garmin-developer-program.md) (branch `research/garmin-developer-program`), which covers the Personal, Business Starter and Enterprise tiers and Garmin's agreement. This doc does not repeat that work.

The question: besides Business Starter, which **official** routes could get an athlete's Garmin data into BH Cycling, and what does each give and cost?

All sources were fetched on **2026-12-04** unless a row says otherwise. **C** = confirmed: quoted from the owning source (Garmin, Apple, Google, the vendor, or Intervals.icu's own developer). **I** = inferred: my reading, or a secondary source quoting the owner. **U** = unverified: nothing public settles it.

**One access gap.** Garmin's support site (`support.garmin.com`) refused automated fetches with HTTP 403. The Garmin FAQ lists for Apple Health and Health Connect below are therefore taken from search-index snippets of those pages and from articles that quote them, not from a page we read ourselves. They are marked **I**, even where three sources agree.

## Sources

| Short name                     | URL                                                                                                                              | Version seen                                      |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| Garmin FAQ: Apple Health       | https://support.garmin.com/en-US/?faq=lK5FPB9iPF5PXFkIpFlFPA                                                                     | 403 to fetch; seen via search snippets and quotes |
| Garmin FAQ: Health Connect     | https://support.garmin.com/en-US/?faq=JToBEy0jfe6pIygark2Ui5                                                                     | 403 to fetch; seen via search snippets and quotes |
| the5krunner (Apple Health)     | https://the5krunner.com/2025/06/20/garmin-to-add-health-connect-support-to-apple/                                                | Published 2025-06-20, last updated 2026-10-03     |
| Android Central (HC)           | https://www.androidcentral.com/wearables/garmin/heres-everything-garmin-will-and-wont-share-with-google-health-connect           | 2025-06-30                                        |
| UltraFit360                    | https://ultrafit360.com/blog/garmin-apple-health-health-connect                                                                  | Updated 2026-10-09                                |
| Health Connect: read data      | https://developer.android.com/health-and-fitness/guides/health-connect/develop/read-data                                         | Live                                              |
| Play: Health Connect policy    | https://support.google.com/googleplay/android-developer/answer/12991134                                                          | Live                                              |
| App Review Guidelines          | https://developer.apple.com/app-store/review/guidelines/                                                                         | Live (5.1.3, 2.5.1)                               |
| react-native-healthkit         | https://github.com/kingstinct/react-native-healthkit (npm `@kingstinct/react-native-healthkit`)                                  | 16.2.0, 2026-10-12                                |
| react-native-health            | npm `react-native-health`                                                                                                        | 1.19.0, 2024-10-15                                |
| react-native-health-connect    | https://github.com/matinzd/react-native-health-connect                                                                           | 5.0.0, 2026-12-03                                 |
| Garmin program overview        | https://developer.garmin.com/gc-developer-program/overview/                                                                      | Live                                              |
| Garmin program FAQ             | https://developer.garmin.com/gc-developer-program/enterprise/program-faq/                                                        | Live                                              |
| DC Rainmaker                   | https://www.dcrainmaker.com/2026/10/garmin-connect-api-revamps-connect-developer.html                                            | 2026-10-21                                        |
| Terra: credentials             | https://docs.tryterra.co/help-center/help-topics/connecting/getting-a-provider-developer-app-approved/managed-vs-own-credentials | Undated                                           |
| Terra: Garmin page             | https://tryterra.co/integrations/garmin                                                                                          | Live                                              |
| Terra: pricing                 | https://tryterra.co/pricing                                                                                                      | Live                                              |
| Terra: program pause blog      | https://tryterra.co/blog/garmin-connect-developer-program-pause                                                                  | 2026-09-07                                        |
| ROOK: pricing                  | https://www.tryrook.io/pricing                                                                                                   | Live                                              |
| Spike: pricing                 | https://www.spikeapi.com/pricing                                                                                                 | Live                                              |
| Spike: Garmin blog             | https://www.spikeapi.com/blog/garmin-api-integration-spike                                                                       | 2026-01-29                                        |
| Thryve: pricing                | https://www.thryve.health/pricing                                                                                                | Live                                              |
| Thryve: integration guide      | https://www.thryve.health/blog/wearable-api-integration-guide-for-developers                                                     | Seen via search snippet only                      |
| Open Wearables: Garmin         | https://openwearables.io/integrations/garmin.md                                                                                  | Undated                                           |
| Intervals.icu forum, API topic | https://forum.intervals.icu/t/api-access-to-intervals-icu/609                                                                    | Posts 875–915 read (last post 2026-12-03)         |
| Intervals.icu old API terms    | https://forum.intervals.icu/t/intervals-icu-api-terms-and-conditions/114087                                                      | Post 8 (2026-12-01) marks them superseded         |
| Intervals.icu API Terms        | https://www.intervals.icu/api-terms/                                                                                             | "Effective date: 31st December 2026"              |

## Short answer

- **No official route gives back what Intervals.icu gave for free: full history plus streams plus a route map plus wellness.**
- **Apple Health / Health Connect (via the Garmin Connect app)** is free, needs no Garmin approval and no backend, and keeps health data on the phone. But Garmin writes a thin copy: workouts **without a GPS track**, **without power**, and on iOS with only the min and max heart rate of a workout. It writes sleep and steps. It does not write HRV, and resting HR is unclear. History is short: about two weeks back on iOS, and on Android only what Garmin wrote since sharing was turned on. It is good for wellness and for "a ride happened, this long, this far", not for Activity Details, the route map or power analysis.
- **Garmin Enterprise** is the only route that adds Garmin history ("1 month +"), pull and the verified badge. It costs a $1,000 entry credit and a negotiated fee per monthly active user from 2027-04-01 (press). It carries the full Starter backend burden.
- **Aggregators (Terra, ROOK, Spike, Thryve, Open Wearables)** are **not a separate official route**. Terra, Thryve and Open Wearables say outright that you bring your own Garmin developer credentials, so Garmin's Starter or Enterprise rules, cap and history limits apply to you anyway. They then add $399–$499+ a month on top. Spike claimed in January 2026 that "no separate Garmin approval is required", which predates Garmin's October 2026 relaunch and is unconfirmed now.
- **Intervals.icu** will "probably" turn Garmin activities into a Garmin-ID stub like Strava's, with no date yet but "some lead time", "all to be negotiated before April 2027". For Garmin wellness it says "Maybe. We will certainly aim for that". Its developer has also said bridge apps "need to get your own connection to Garmin to get activity data".

## 1. Apple HealthKit and Android Health Connect

### 1.1 What the Garmin Connect app writes

| Data                             | Apple Health (iOS)                                                                                                                                                         | Health Connect (Android)                                                                                                                                                                                                                 |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Workouts / activities            | Yes: "Workouts (activities uploaded to Garmin Connect…)". **I** (Garmin FAQ via the5krunner and search snippets)                                                           | Yes, as "activity data": "active and total calories, cycling pedal cadence, distance, elevation gained, heart rate, speed, steps, swimming strokes". **I** (Garmin FAQ via Android Central and UltraFit360)                              |
| Route / GPS                      | **No**: "Any associated GPS track will NOT be written to Apple Health." **I** (Garmin FAQ, via three sources that agree)                                                   | Not listed. No source says Garmin writes an `ExerciseRoute`. **U** (likely no)                                                                                                                                                           |
| Power                            | Not listed. **U** (likely no)                                                                                                                                              | Not listed. Android Central says running power is explicitly excluded; cycling power is not on the list. **I**                                                                                                                           |
| HR during a workout              | Only "high and low heart rate values for timed activities". All-day HR is synced. **I** (Garmin FAQ via the5krunner and search snippets)                                   | "Heart rate" is on the activity list. Whether it is a full sample series is **U**.                                                                                                                                                       |
| Sleep                            | "Sleep Analysis" (stages since a 2023 app update). **I**                                                                                                                   | "Sleep stages". **I**                                                                                                                                                                                                                    |
| HRV                              | Not listed. **I** (absence from the quoted list)                                                                                                                           | Not listed. "HRV status" is among Garmin's proprietary metrics that are not shared (Android Central). **I**                                                                                                                              |
| Resting HR                       | Not listed. Secondary sources disagree. **U**                                                                                                                              | Not listed. **U**                                                                                                                                                                                                                        |
| Steps                            | Yes. **I**                                                                                                                                                                 | Yes ("steps and step distance"). **I**                                                                                                                                                                                                   |
| Training load, Body Battery etc. | No. **I**                                                                                                                                                                  | No: Body Battery, training load, training effect, intensity minutes, endurance score are not shared (Android Central). **I**                                                                                                             |
| When it writes                   | Only "while the Garmin Connect app is open in the foreground"; otherwise the transfer completes on the next sync with the app open. **I** (Garmin FAQ via search snippets) | "After each successful device sync". Requires Android 14+. **I** (Garmin FAQ via search snippets)                                                                                                                                        |
| How far back                     | Health shows Garmin data from "up to two weeks prior to the sharing being enabled" (RISE help, other help pages). A Garmin forum thread reports ~30 days. **I**            | Garmin: not stated. A forum user reports only the current day was pushed, with no history. **I** Health Connect itself lets a reader see 30 days before its first permission grant unless it holds the history permission (below). **C** |

**Does a workout carry enough to show a ride?** **Partly, on both platforms.** **I**

- Enough for a list row or a calendar tile: type, start, duration, distance, calories, elevation (Android), and HR min/max (iOS).
- Not enough for Activity Details as BH Cycling builds them today: no route map (no GPS), no power, no power or HR streams on iOS, no laps or intervals, and no Intervals.icu metrics (load, zones). The FIT file never reaches the health store.
- It cannot feed Fitness / Fatigue / Form: no power and no load, and only ~2 weeks of history.

### 1.2 Reading it from Expo

BH Cycling is on Expo SDK 57 / React Native 0.86 (`package.json` on `main`) and already ships dev builds, so native modules are not a new cost.

| Platform | Library                                     | Status                                                                                                                                                                                                                                                                                                           |
| -------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| iOS      | `@kingstinct/react-native-healthkit` 16.2.0 | Active (released 2026-10-12). Ships an Expo config plugin (`"plugins": ["@kingstinct/react-native-healthkit"]`, with a `background` option). "It will not work in Expo Go", so a dev client is needed. Workouts come back as proxies with `getWorkoutRoutes()` and statistics; 75+ workout types. **C** (README) |
| iOS      | `react-native-health` 1.19.0                | Last release 2024-10-15. Not the one to pick. **C** (npm)                                                                                                                                                                                                                                                        |
| Android  | `react-native-health-connect` 5.0.0         | Active (released 2026-12-03). The Expo config plugin now ships inside the package; `expo-health-connect` is deprecated. Needs `expo-build-properties`, `expo prebuild`, no Expo Go. 5.x needs RN 0.76+ and the New Architecture. 6.x needs RN 0.89+, so Expo apps "must stay on 5.x" for now. **C** (README)     |

Platform rules that shape the reads:

- **Health Connect history window.** "By default, all applications can read data from Health Connect for up to 30 days prior to when any permission was first granted." Older reads need `PERMISSION_READ_HEALTH_DATA_HISTORY`. **C** (Android read-data guide) That only helps if Garmin wrote older data, which it does not seem to (§1.1).
- **Health Connect background reads** need `READ_HEALTH_DATA_IN_BACKGROUND`; otherwise read in the foreground. **C** (same guide) BH Cycling reads on screen open today, so foreground is enough.
- **HealthKit** has no equivalent 30-day read window; an app reads whatever the store holds once the user grants each type. **I** (Apple docs not fetched; the library's `queryWorkoutSamples({ limit: 0 })` reads all)
- **Source filtering.** BH Cycling would filter samples to the Garmin Connect source (HealthKit `sourceRevision`, Health Connect `DataOrigin`) to avoid double counts with the phone's own steps and Apple Watch data. **I**

### 1.3 Store review rules

**App Store** (**C**, App Review Guidelines):

- 5.1.3(i): health data from HealthKit may not be used or disclosed to third parties "for advertising, marketing, or other use-based data mining purposes other than improving health management, or for the purpose of health research, and then only with permission". "You must disclose the specific health data that you are collecting from the device."
- 5.1.3(ii): apps "may not store personal health information in iCloud".
- 2.5.1: "HealthKit should be used for health and fitness purposes and integrate with the Health app."
- BH Cycling also needs the HealthKit entitlement and `NSHealthShareUsageDescription` (the config plugin sets these). **I**

**Google Play** (Play Console help, Health Connect permissions):

- Access "is strictly limited to apps providing clear user benefit within specific, approved use cases", which include "fitness, wellness and coaching". **C**
- Each data-type permission is requested in Play Console with a justification and is reviewed; vague justifications and over-asking are common denial reasons. **C**
- No transfer or sale to third parties such as ad platforms, no ads, no credit/insurance/employment decisions; sharing needs explicit consent; encryption at rest and in transit; a privacy policy covering storage, use, sharing and deletion. **C**
- The help page does not address server-side processing directly; the full "Health Permissions by Android" policy was not read. **U**

### 1.4 Does reading on-device avoid server-side health data?

**Yes, if BH Cycling only reads and shows it on the phone.** BH Cycling already fetches Intervals.icu data client-side into TanStack Query (ADR 0005), with no copy in Firestore. Health-store reads fit the same model: no webhooks, no Firestore copy, no deletion pipeline on the server. **I**

It does not remove the privacy work:

- It is still health data under GDPR Art. 9, processed by the app. The Health Data Consent spec (#517) consent and privacy-policy sections would need a HealthKit / Health Connect section. **I**
- Store disclosure is still required: App Privacy "Health & Fitness" label on iOS, Data safety form and Health Connect declarations on Android. **I**
- If BH Cycling ever uploads it (to Firestore, Sentry breadcrumbs, or Intervals.icu), the server-side burden comes back. Sentry scrubbing should keep health values out of events. **I**

**Garmin's terms do not apply to this route.** The data reaches BH Cycling through Apple's and Google's frameworks under the user's permission, not through Garmin's API, so the Garmin Connect Developer Program Agreement (§5.2(o), brand attribution) does not bind BH Cycling here. **I** (no Garmin text addresses health-store data; this is my reading of the agreement's scope, which licenses "the API")

## 2. Garmin Enterprise

| Item           | Finding                                                                                                                                                                                                                                                              |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Price model    | Garmin: "Available options and commercial terms are tailored based on business and technical requirements." No figure. **C** (Overview)                                                                                                                              |
| Reported price | "an initial $1,000 entry fee, which is a credit towards your monthly active user bill"; you "pay on a per-user basis, for 'active monthly users'"; the rate is "to be negotiated on a per-company basis"; "By April 1st, 2027". **I** (DC Rainmaker)                 |
| History        | "Historical Data: 1 month +". Backfill is "Supported with Enterprise Access only". **C** (Overview, API pages; see the earlier doc) Open Wearables describes backfill as "a request-and-wait chain", one at a time per account, and lists a "30-day backfill". **I** |
| Delivery       | "Push or Ping/Pull". **C**                                                                                                                                                                                                                                           |
| Users          | "Unlimited". **C**                                                                                                                                                                                                                                                   |
| Support        | "Technical Support: Included". **C**                                                                                                                                                                                                                                 |
| Verified badge | "Verification is a part of the Enterprise Access onboarding process" (Garmin getting-started guide, quoted in forum post 896). **I**                                                                                                                                 |
| Getting in     | One applicant had no reply three weeks after applying (forum post 904, 2026-11-18). **I**                                                                                                                                                                            |

What Enterprise does **not** change: the same webhook / Firestore / FIT-parsing backend as Starter, the same brand attribution, the same §5.2(o) ban on passing data on. **I** (earlier doc §3–§4)

For BH Cycling: "1 month +" of history is still short of the ~6 weeks Fitness / Fatigue / Form needs, unless the negotiated window is longer. **I**

## 3. Commercial aggregators

**The key finding: an aggregator does not replace your own Garmin access.** Garmin's agreement bans passing API data to anyone "not approved by Garmin in writing" (§5.2(o), earlier doc), and DC Rainmaker reports Garmin "shut off access to the API for [Terra], until they followed the rules". **I** Most vendors now say you bring your own Garmin credentials:

| Vendor         | Garmin credentials                                                                                                                                                                                                                                | Garmin data and history                                                                                                                                                                  | Price for a few hundred users                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Terra          | **Your own.** Garmin is under "Required": "For Garmin, enter the client ID and client secret of your own OAuth 2.0 production app", and "that provider's own approval process and user limits apply to your app". **C** (Terra docs, Garmin page) | Activity (with `power_data`, `heart_rate_data`, GPS), Body, Daily, Sleep. "Historical Data with HTTP Requests", no window stated. **C** History still depends on your Garmin tier. **I** | Quick Start "From $499 / month" ($399 billed annually), 100,000 credits; an active authentication "costs 200 Unified API credits per month" → ~500 users included. **C** |
| ROOK           | Not stated on the pages we read. **U**                                                                                                                                                                                                            | Not checked in ROOK's own docs. **U**                                                                                                                                                    | Core "$399USD" per month, "Up to 750 active users". **C**                                                                                                                |
| Spike          | "No separate Garmin approval is required"; "Spike maintains the Garmin Connect Developer Program partnership" (2026-01-29, before Garmin's October relaunch). **C** as Spike's claim; current validity **U**                                      | GPS, HR zones, resting HR, HRV (RMSSD), sleep stages; power not mentioned; "about a month" of history, longer case by case. **C** (Spike blog)                                           | Sandbox "Starts from $450/month"; production "Custom". **C**                                                                                                             |
| Thryve         | **Your own**: you apply to Garmin, Garmin issues a consumer key and secret, you share them with Thryve. **I** (Thryve guide, search snippet only)                                                                                                 | HR, sleep stages, activity, stress, VO₂ max. **I**                                                                                                                                       | Start Up "499 €" per month, "Up to 500 users", "€0.50 per additional user". **C**                                                                                        |
| Open Wearables | **Your own**: Garmin issues credentials to organisations; "the approval wait is yours". MIT-licensed, self-hosted. **C** (Open Wearables page)                                                                                                    | Workouts, sleep, dailies, HR/HRV/resting-HR time series, power, location; "30-day backfill" (Enterprise-only on Garmin's side). **C** as listed                                          | Free software; you pay hosting. Your deployment hosts the push endpoint. **C**                                                                                           |

**Are they an official route?** Only in the sense that they speak Garmin's official API with **your** Garmin key (Terra, Thryve, Open Wearables). In that setup they are a paid processor sitting on top of Business Starter or Enterprise, not an alternative to it. The Starter cap, "no history", the "Unverified" label and the brand rules all still apply. **I** A vendor that serves Garmin data under **its own** key would need Garmin's written approval under §5.2(o). Spike claims a partnership but published no post-relaunch statement. **U**

They also move the health data to a third party (the vendor), which adds a processor to the privacy policy and DPA under #517. **I**

## 4. Intervals.icu's own plans

From the API topic, posts 875–915 (**C** as the developer's words, **I** as to outcome):

- **Activities:** "Yes probably a stub like Strava. I do not have any dates yet but there will be some lead time. There are a lot of questions to resolve, where does Garmin data end and our data start etc.. All to be negotiated before April 2027." (post 908, 2026-12-02)
- **Bridge apps:** "You need to get your own connection to Garmin to get activity data. Garmin have re-launched the program so this is much easier to do now." (post 883, 2026-10-24)
- **Derived data** (power/HR curves, zone times): "Probably/maybe but none of this has been finalised yet." (post 890, 2026-10-26)
- **Wellness:** "Maybe. We will certainly aim for that. If not then we will need to implement some per-field origin." (post 905, 2026-12-02)
- **Workout push to Garmin:** "This one is hopeful." (post 905)
- **ID matching:** "Garmin understands the need for intervals users to match IDs and they are going to work with us" (post 878).

No post says Intervals.icu will keep serving Garmin activity data to OAuth apps that Garmin approves. Post 906 asked exactly that; the answer (post 908) was the stub. **C**

**New Intervals.icu API Terms** ("Effective date: 31st December 2026", replacing the 2025 forum terms per post 8 of topic 114087):

- "We do not guarantee continued access to a particular Third-Party Source or its data." (cl. 7.4) **C**
- "Garmin-sourced data is subject to attribution requirements where applicable"; "Some data may be excluded from onward API export entirely"; "An unavailable activity may be represented by a limited placeholder rather than by the underlying activity data." (Schedule 1, item 5) **C**
- "Availability of a field or endpoint does not mean that every downstream use is authorised." (cl. 7.1) **C**
- Credentials "must not be … embedded in publicly distributed code or client-side assets" (cl. 3.3) and "secure token storage" (cl. 8.1). **C** The developer said an athlete's token on their own device is "ok", but "keeping it in memory and fetching from the server when your app is launched is probably safer" (post 908). **C** BH Cycling should check its token handling against 3.3 and 8.1 before 2026-12-31. **I**

Timeline: Garmin's terms push this toward **April 2027** (post 908; DC Rainmaker's Enterprise billing date is also 2027-04-01). **I**

## Comparison

| Route                             | History an athlete gets                             | Power / HR streams                | Route map | Sleep / HRV / resting HR                   | Cost (few hundred users)                                 | Backend / health-data burden                                         |
| --------------------------------- | --------------------------------------------------- | --------------------------------- | --------- | ------------------------------------------ | -------------------------------------------------------- | -------------------------------------------------------------------- |
| Apple Health (Garmin Connect)     | ~2 weeks before sharing on, then ongoing **I**      | No power; HR min/max only **I**   | No **I**  | Sleep yes; HRV no; resting HR **U**        | Free                                                     | None server-side; on-device read, store review, consent              |
| Health Connect (Garmin Connect)   | From when sharing is on; 30-day read window **I/C** | No power; HR listed, series **U** | No **U**  | Sleep stages yes; HRV no; resting HR **U** | Free                                                     | None server-side; Play health-permission review, Android 14+         |
| Garmin Business Starter           | None (from connect day) **C**                       | Yes, via FIT parsing **I**        | Yes **I** | Yes (Health API) **I**                     | Free, ~1,000 cap **I**                                   | Webhooks, Firestore store, FIT parser, deletion, Garmin branding     |
| Garmin Enterprise                 | "1 month +" **C**                                   | Yes **I**                         | Yes **I** | Yes **I**                                  | $1,000 credit + negotiated per-MAU from 2027-04-01 **I** | Same as Starter, plus a commercial contract                          |
| Aggregator (Terra, Thryve, ROOK…) | Your Garmin tier's limit (own key) **I**            | Yes (Terra) **C**                 | Yes **C** | Yes **C/I**                                | $399–$499/month on top of Garmin **C**                   | Vendor stores health data; still your Garmin key, terms and branding |
| Open Wearables (self-hosted)      | Your Garmin tier's limit **C**                      | Yes **C**                         | Yes **C** | Yes **C**                                  | Hosting only, on top of Garmin                           | You run the service and store everything                             |
| Intervals.icu after the change    | Stub only for Garmin activities **I**               | No (stub) **I**                   | No **I**  | Wellness "Maybe" **C**                     | Free                                                     | As today                                                             |

## Open questions

1. Read Garmin's two support FAQs in a browser to confirm the lists above, especially resting HR, HR series on Health Connect, and whether Garmin writes an exercise route. **U**
2. Test on a real Garmin + iPhone and Garmin + Android: what a Garmin ride looks like in each store, and how far back it goes. **U**
3. Whether Spike or ROOK still serve Garmin data under their own key after Garmin's October 2026 relaunch. Ask them in writing. **U**
4. The full Google Play "Health Permissions by Android" policy text on server-side processing. **U**
5. Intervals.icu's stub shape and date, and the wellness decision. Watch topic 609. **U**
