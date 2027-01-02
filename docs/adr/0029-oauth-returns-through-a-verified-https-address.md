# The Intervals.icu OAuth flow returns through a verified HTTPS address

## Status

Accepted

## Context

Intervals.icu returns to the app through a redirect address. The best practice for native apps ([RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)) prefers an HTTPS address that the app claims: the website names its apps, and iOS and Android check that before they hand the address over.

## Decision

- The redirect is an address on `bh-cycling.web.app` ([ADR 0024](0024-public-website-on-a-free-firebase-subdomain.md)). Production, staging and dev each have their own path, so two of our apps on one Android phone never compete for it.
- iOS receives it through the auth session's HTTPS callback, which needs the `webcredentials` association and iOS 17.4. The app's minimum is therefore iOS 17.4.
- Android receives it through a verified App Link that matches the exact path.
- When the system doesn't hand the address to the app, a static page asks the athlete to try again. It never forwards the code to a custom scheme. The Garmin Connection's shared return address is the one exception, in [ADR 0030](0030-the-garmin-return-page-may-pass-the-code-to-the-app.md).
- The custom scheme stays for other links, but Intervals.icu no longer accepts it as a redirect.

### Considered and rejected

- **Keeping iOS 16.4 with a custom-scheme fallback:** two kinds of redirect would have to stay registered and tested, for a small group of old devices.
- **An HTTPS page that forwards to the custom scheme:** it adds a step and gives up the check that the HTTPS address is for.

## Consequences

- iPhones that can't run iOS 17.4 can't install the app: the iPhone X, the iPhone 8 and older.
- Connecting depends on the two files in `website/.well-known`. A new signing key, bundle ID or Apple team means updating them and deploying the website before the build ships.
- The iOS provisioning profiles need the Associated Domains capability.
- Local builds signed with a debug key can't receive the Android redirect.
