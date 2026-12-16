# BH Cycling writes to Intervals.icu, asking for write scopes only where a feature writes

## Status

Accepted

## Context

Until now BH Cycling only read from Intervals.icu: every scope it asked for was `:READ`. Entering a Weight is the first feature that writes, and more are expected. Intervals.icu stays the only place that data lives: BH Cycling doesn't keep its own copy of what the athlete enters.

On the Intervals.icu consent page the athlete picks READ or UPDATE for each area, starting from what the app asked for. `WRITE` implies `READ`. So the scope the athlete grants can differ from the one requested, in either direction. A new scope can only be gained by authorizing again, and Intervals.icu applies the latest authorization's scopes to every token the app holds for the athlete ([ADR 0018](0018-health-data-consent-apart-from-intervals-connection.md)).

## Decision

- Every authorization (connecting, giving Health Data Consent, reconnecting after a 401) asks for `:WRITE` in the areas where BH Cycling has a feature that writes, and `:READ` elsewhere. Today that is `WELLNESS:WRITE`, asked for with Health Data Consent, for entering Weight.
- Athletes connected before a write feature existed are not made to authorize again. The feature checks the granted scope when the athlete first uses it, and without the write scope it explains why and offers to authorize again.
- Each request carries the full set of scopes the athlete keeps, so gaining a write scope never drops a read scope, and withdrawing Health Data Consent drops `WELLNESS:READ` and `WELLNESS:WRITE` together.
- A feature that writes always reads the granted scope, never assumes it: the athlete may have left READ ticked.
- Each future write feature follows the same rules: it adds its `:WRITE` to the requests and handles the missing scope on first use.

### Considered and rejected

- **Asking for every write scope up front:** it makes every athlete grant writes they may never use, against data minimisation.
- **Asking for a write scope only on first use, for everyone:** it adds a second trip through the Intervals.icu consent page for every new athlete, though that page already offers UPDATE next to READ.
- **Making every connected athlete authorize again when a write feature ships:** a forced trip for a feature many won't use.
- **Keeping entered data in BH Cycling:** two sources of truth, and health data on our backend that Intervals.icu and a coach never see.

## Consequences

- Whether the Intervals.icu consent page preselects UPDATE when the app asks for `:WRITE` is not documented. It doesn't change the decision, since the granted scope is always checked, but it decides how many athletes meet the authorize-again prompt.
