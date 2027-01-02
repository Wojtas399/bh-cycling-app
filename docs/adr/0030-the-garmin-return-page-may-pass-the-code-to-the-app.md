# The Garmin return page may pass the code on to the app

## Status

Accepted

## Context

[ADR 0029](0029-oauth-returns-through-a-verified-https-address.md) says a page that catches an OAuth redirect never forwards the code to a custom scheme. Any app can claim a custom scheme, so forwarding gives up the check that a verified HTTPS address is for.

The Garmin Connection has one return address for all three of our apps, `https://bh-cycling.web.app/oauth/garmin`. On iOS the sign-in session takes it, as it does for Intervals.icu. On Android a verified App Link on that address would belong to every one of our apps at once, so a phone with two of them would offer a choice or open the wrong one, which #641 left open.

The app that started the sign-in finishes it. It passes the state and the code to `completeGarminConnection`, and the backend accepts the call only from the athlete who started (`docs/garmin-data-contract.md`).

## Decision

On Android the page at the return address passes the state and the code on to the app that the state names:

- It opens the app by its package name, through an `intent:` address, with a button that does the same as a backup.
- It passes on nothing but the state and the code, and only to our three packages. It stores and sends nothing, sends no referrer and loads nothing from another site.
- With a state it doesn't recognise, and outside Android, it passes nothing on and asks the athlete to go back to the app and connect again.

Passing the code on is safe enough here, unlike in ADR 0029, because:

- all three apps share the one address, and the state names the app, so the page picks the app by its package name and no other app can claim the address;
- the code works once, and it is useless without the backend's secret half of the exchange;
- the backend accepts the code only from the athlete who started the attempt.

ADR 0029 still holds for Intervals.icu.

### Considered and rejected

- **An App Link on the shared address:** every one of our apps would claim it, so a phone with two of them would offer a choice or open the wrong one.
- **Finishing on the backend and passing only an outcome to the app,** as the page did before: the backend couldn't tell whether the athlete who signed in was the one who started. A sign-in address sent to someone else could bring that person's Garmin data into the sender's account.

## Consequences

- No other app on Android can take the address, because the `intent:` address names the package.
- The code stays in the address, so it stays in the browser's history on Android. Someone else who gets it, from the history, a screenshot or a shared link, can't use it: they lack the secret half of the exchange, and the backend accepts the code once and only from the athlete who started.
- The page holds the three package names. A new package name means changing `website/oauth/garmin.js` and deploying the website before the build ships.
- The backend, the page and the app share the format of the state. A change to it needs all three.
- Without JavaScript the page passes nothing on, and the athlete connects again from the app.
- The app never logs the code, keeps it out of what it reports to Sentry, and Sentry filters `code` and `state` out of any address it records.
