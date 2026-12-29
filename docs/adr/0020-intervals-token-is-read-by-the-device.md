# The device reads the Intervals.icu token and calls Intervals.icu itself

## Status

Accepted

## Context

The Intervals.icu access token sits in Firestore in plain text, and the athlete's own device reads it and calls the Intervals.icu API directly. The token carries no expiry and no refresh token, so a leaked token works until it is revoked. A security review weighed whether the token should never leave the server.

## Decision

The token stays where it is. Only a Cloud Function writes it, the owner alone can read it, with a verified email, sign-out deletes the device's copy, the app asks for a write scope only where a feature writes ([ADR 0026](0026-write-scopes-only-where-a-feature-writes.md)), and disconnecting or deleting the account revokes it on Intervals.icu. GDPR Article 32 asks for security fit for the risk. A token for one athlete, on a device already signed in as that athlete, meets that bar.

- The Intervals.icu consent page shows a READ and a WRITE box for each scope, whatever the app asks for. An athlete who ticks WRITE where the app asked for READ gets a token that can write there, and Intervals.icu stores only the higher scope, such as `WELLNESS:WRITE`. The app accepts that token and counts a write scope as the read scope it covers: refusing it would leave the athlete unable to connect over one box. A leaked token of that kind could change the athlete's data on Intervals.icu, not only read it. The safeguards below still hold, and the risk stays with one athlete.

- The OAuth flow uses PKCE, so an app that intercepts the redirect to the custom scheme can't redeem the code through our function under another account.
- No log line, Sentry event or data export carries the token.
- Only the controller has access to the Firebase projects.

### Considered and rejected

- **Proxying every Intervals.icu call through Cloud Functions:** the token never reaches the device, but every screen refresh becomes several function calls. That means cold starts, a real risk of leaving the free tier, and rewriting the whole API layer against ADR 0005. It mostly protects against someone holding an unlocked, signed-in phone, who sees the data in the app anyway.
- **Encrypting the token in Firestore:** the device needs the token in plain text, so the key would have to reach the device too.

## Consequences

Anyone with admin access to a Firebase project can read every athlete's token. The privacy policy says the token is stored in Firebase and used only to read the athlete's data from Intervals.icu.
