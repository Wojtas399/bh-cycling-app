# Connect to Garmin directly through Business Starter

## Status

Accepted.

## Context

Garmin's new API terms make Intervals.icu withhold data it received from Garmin. Most Intervals.icu athletes record on a Garmin, so most Activities would reach BH Cycling as Withheld Activities with no metrics, Route or profile. Intervals.icu plans a stub "like Strava", to be settled "before April 2027". Whether Wellness and Fitness/Fatigue/Form survive is undecided. We don't expect Garmin to reverse course.

Options weighed (research: `research/garmin-developer-program` and `research/garmin-data-routes` branches):

- **Rely on Intervals.icu only** and degrade gracefully. It's free and needs no backend, but the athlete loses everything Garmin recorded.
- **Apple Health / Health Connect**, as written by the Garmin Connect app. Also free and stays on the device, but workouts carry no power, no GPS and on iOS only min/max HR. That's enough for a tile, not for Activity Details, the Route map or Fitness.
- **Garmin Business Starter**: free, push-only, no history before the connection, a "Limited" user cap (about 1,000, per press), an "Unverified app" label on Garmin's consent screen.
- **Garmin Enterprise**: history, pull, unlimited users and verification, but paid (press: a $1,000 entry credit plus a negotiated fee per active user from 2027-04-01).
- **Aggregators** (Terra, Thryve, ROOK, Spike, Open Wearables): they need our own Garmin key anyway, so they add a fee on top of Starter or Enterprise without lifting its limits.

## Decision

- BH Cycling offers an optional **Garmin Connection** through Garmin's **Business Starter** tier.
- **Intervals.icu stays the first source.** Garmin data only fills in what Intervals.icu withholds, so the app behaves the same before and after the block.
- **Ship before Intervals.icu's block lands.** Starter has no history, so every week connected before the block is data the athlete would otherwise lose for good.
- No history before the connection day. Older Garmin rides come back only through the athlete's own FIT upload to Intervals.icu.
- At the user cap, new athletes can't connect. Moving to Enterprise is a separate, paid decision for later.
- Apple Health and Health Connect stay out for now and may be weighed later on their own.

## Consequences

- BH Cycling gets a real backend for the first time: an OAuth token exchange, webhook Cloud Functions that answer Garmin's pushes, and Firestore as the store of record, since whatever we fail to store is gone. Garmin FIT files are parsed on our side.
- BH Cycling stores health data received from Garmin, under Garmin's terms: notice and consent with easy withdrawal, deletion on disconnect, deregistration and Account Deletion, and breach reports to Garmin within 24 hours. This ties into the Health Data Consent spec.
- Garmin's brand guidelines bind every screen that shows Garmin data, including combined outputs such as Fitness/Fatigue/Form.
- Applying needs a public website and a published privacy policy.
- Garmin may start charging for Starter on 30 days' notice or end the agreement on 30 days' notice. BH Cycling may not earn income from the API without Garmin's written permission.
