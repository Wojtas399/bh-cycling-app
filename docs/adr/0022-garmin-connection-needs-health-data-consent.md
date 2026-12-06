# The Garmin Connection needs Health Data Consent

## Status

Accepted.

## Context

The Garmin Connection (ADR 0021) is push-only: Garmin sends an athlete's data once, and whatever BH Cycling doesn't store is gone. So BH Cycling keeps that data on its servers, unlike Intervals.icu data, which the app only fetches and shows. That covers activities with their FIT files, and sleep, HRV and resting heart rate.

Health Data Consent (ADR 0018) covers Wellness only, because Activities from Intervals.icu just pass through the phone. Garmin activities are different. They carry full heart-rate streams, BH Cycling keeps them with no end date, and Garmin's own data-processing annex lists "data relating to the health of a data subject". We treat them as health data under GDPR Article 9. Garmin's terms (§15.4) also ask for notice, consent that is easy to withdraw, and the rights to access, erase and export.

Since then, [ADR 0025](0025-heart-rate-in-activities-needs-health-data-consent.md) has extended Health Data Consent to heart rate in Intervals.icu Activities, and the consent version has moved to 2. Intervals.icu Activities still pass through the phone and are never stored.

## Decision

- Only an athlete with a current Health Data Consent can connect Garmin. If they don't have one, the screen shown before Garmin's consent page asks for it: the 16+ statement and the consent text. That screen also says what BH Cycling stores, where, for how long and how to remove it.
- There is one consent for health data from any Source. It is not split by Intervals.icu and Garmin. The consent text says Wellness stays off our servers unless the athlete connects Garmin. If that text has already reached athletes, its version goes up.
- Withdrawing Health Data Consent ends the Garmin Connection and deletes all its data, activities included, because they hold heart rate. The Intervals.icu connection stays. The **Dane o zdrowiu** switch warns about this before it turns off.
- BH Cycling stores Garmin activities (summary and FIT file) and health summaries (sleep, HRV, resting heart rate), and nothing else Starter offers.
- FIT files go to Cloud Storage and summaries go to Firestore, both in the EU (ADR 0019). Only the server writes. The athlete's own app reads them under the security rules. Garmin tokens never leave the server.
- All Garmin data is deleted when the athlete:
  - disconnects Garmin;
  - deregisters on Garmin;
  - deletes their account;
  - withdraws the consent;
  - asks by email.

  Health summaries are also deleted when the athlete removes the Health permission on Garmin. Otherwise the data is kept with no end date.

### Considered and rejected

- **Garmin activities without consent, like Intervals.icu activities:** they would put stored heart-rate streams on the server with no Article 9 basis.
- **A separate Garmin consent:** two records and two switches for the same kind of data.
- **Keeping activities with heart rate stripped after withdrawal:** more work, and it leaves rides that look broken.
- **Keeping data after disconnecting**, so a reconnect doesn't lose history Starter can't backfill: it contradicts "easy to withdraw".

## Consequences

- An athlete under 16, or one who won't consent, can't connect Garmin. Their Garmin rides stay Withheld Activities.
- Reconnecting starts from an empty history.
- Cloud Storage in the EU has no free quota. The estimate is a few dollars a month at about 1,000 athletes.
- The owner must report a breach to Garmin within 24 hours (§5.1(g–h)). The privacy policy needs a Garmin section covering storage, retention, deletion and access requests by email.
