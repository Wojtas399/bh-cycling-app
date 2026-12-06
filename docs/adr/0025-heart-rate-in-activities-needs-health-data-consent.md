# Heart rate in Activities needs Health Data Consent

## Status

Accepted

## Context

Health Data Consent ([ADR 0018](0018-health-data-consent-apart-from-intervals-connection.md)) covered only Wellness, Fitness, Fatigue and Form. Activities still showed average and max heart rate to every connected athlete. Heart rate from a ride likely counts as data concerning health under GDPR Article 9, the reading Garmin's data-processing annex takes and [ADR 0022](0022-garmin-connection-needs-health-data-consent.md) relies on. The privacy policy already lists heart rate in Activities among the data that needs the consent.

Heart rate in Activities comes with the Activities scope, which every connected athlete grants. `WELLNESS:READ` plays no part in it.

## Decision

- Health Data Consent also covers the heart rate of Activities. Without a current consent record, BH Cycling shows no heart rate in Activity Details or Workout Details. Power, Route, duration, distance and load stay.
- A current consent record alone unlocks heart rate in Activities. It doesn't wait for Intervals.icu to grant `WELLNESS:READ`: the consent is the legal basis, and the data comes through a scope the connection already has.
- Without the consent, requests to Intervals.icu leave the heart-rate fields out, so the data never reaches the device. Withdrawing the consent also drops cached Activities that hold heart rate.
- Hidden heart rate leaves no placeholder. An Activity without the consent looks like a ride without a heart-rate monitor.
- The consent version moves to 2, and the consent text names heart rate in Activities. Athletes who gave version 1 are asked again.
- The prompt to authorize again, shown when the consent is current but Intervals.icu no longer shares Wellness, says that heart rate in Activities still shows and that withdrawing the consent in Settings hides it.

### Considered and rejected

- **Heart rate only when the consent is current and Intervals.icu grants `WELLNESS:READ`:** one rule for all health data, but it hides heart rate for a reason that is neither legal nor technical, and athletes who untick Wellness on Intervals.icu would lose it without withdrawing anything.
- **Fetching heart rate and only hiding it:** health data would still reach the device without a legal basis.
- **A hint in place of hidden heart rate:** the consent prompt already shows on Home and Fitness, and Activity Details is mostly about power.

## Consequences

- An athlete who keeps the consent but unticks Wellness on Intervals.icu still sees heart rate in Activities, and the prompt to authorize again explains why.
- Every athlete who consented to version 1 sees the consent prompt again.
