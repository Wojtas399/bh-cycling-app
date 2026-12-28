# A Google sign-in asks once whether the account's password is the athlete's own

## Status

Accepted

## Context

Firebase keeps one account per email address. When someone signs in with Google and a verified password account already exists for that address, Firebase links the two and keeps the password. The Google sign-in proves who owns the address. It doesn't prove who set the password: a stranger may have signed up with that address, and its owner may have clicked the link in the verification email.

## Decision

The first Google sign-in to an account that also has a password opens a question before the app: did you set this password? The auth state is `passwordUnconfirmed` until the athlete answers.

- **Yes** calls `confirmPassword`, which sets the custom claim `passwordConfirmed`. The function accepts only a session opened through Google, so whoever holds the password can't answer for the athlete. The question never comes back.
- **No** calls `deleteAccount` (ADR 0002) and signs out. The next Google sign-in creates a new account with a new `uid`.

A session opened with the password gets no question. When the ID token can't be read, such as without a connection, the app opens and the question waits for the next launch.

### Considered and rejected

- **Removing the password without asking:** an athlete who set it would find it gone, and the app can't tell the two cases apart.
- **Removing only the password after "No":** Firebase ends sessions by refusing to refresh them, so an ID token already issued would keep reading the account for up to an hour. Another sign-in method added by the stranger would stay too. A new `uid` leaves all of them with nothing. Little is lost, because the athlete's training data lives on Intervals.icu.

## Consequences

- After "No" the athlete connects Intervals.icu again and sets their preferences again.
- `setCustomUserClaims` replaces every claim, so a second custom claim has to be merged with this one.
- Deploy `confirmPassword` before the app that calls it.
