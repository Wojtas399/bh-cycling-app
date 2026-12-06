# The public website lives on a free Firebase Hosting subdomain

## Status

Accepted

## Context

The app, the App Store, Google Play and the Garmin Connect Developer Program all need a public privacy policy and terms. Until now the app linked to `example.com`. The website's address is hard to change once it ships: it is compiled into the app, entered in both stores and in the Garmin app, and later Universal Links and App Links would hang off it. Moving it means a store build plus updating every listing. The data controller is the owner as a natural person, and the project prefers free services.

## Decision

- The website is the Firebase Hosting site `bh-cycling` in the `bh-cycling-production` project: `https://bh-cycling.web.app`. One site serves every environment.
- It has three static pages, each in Polish (binding) and English: `/`, `/privacy`, `/terms`. The source is `website/` in this repo, deployed by hand.
- The contact address is a dedicated Gmail account, not a mailbox on our own domain.

### Considered and rejected

- **A paid domain (about 50–100 PLN a year):** independent of Firebase and the hosting provider, and it would allow a mailbox on the domain, but it costs money every year for an app that earns nothing.
- **The project's default site, `bh-cycling-production.web.app`:** free too, but it exposes the environment name in a public URL.
- **GitHub Pages:** free, but serving `/.well-known` for Universal Links from a project site is awkward, and the rest of the backend is already on Firebase.

## Consequences

- Moving to a paid domain later means a new app build, new store listings, a new Garmin app entry and redirects from `bh-cycling.web.app`. Firebase Hosting can attach a custom domain to this same site, so the content and deploy stay the same.
- The website is not tied to a company: if the controller changes, only the pages' text changes.
