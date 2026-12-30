# A Google sign-in asks once whether the account's password is the athlete's own

## Status

Accepted

## Context

Firebase keeps one account per email address. When someone signs in with Google and a verified password account already exists for that address, Firebase links the two and keeps the password. The Google sign-in proves who owns the address. It doesn't prove who set the password: a stranger may have signed up with that address, and its owner may have clicked the link in the verification email.

## Decision

The first Google sign-in to an account that also has a password opens a question before the app: did you set this password? The auth state is `passwordUnconfirmed` until the athlete answers.

- **Yes** calls `confirmPassword`, which sets the custom claim `passwordConfirmed`. The function accepts only a session opened through Google, so whoever holds the password can't answer for the athlete. The question never comes back.
- **No** calls `removeForeignPassword` and signs out. The account, its preferences and any data stored in it stay. The function:
  - removes the password and every sign-in method except Google,
  - ends every session, old ID tokens included: it writes `users/{uid}/security/endedSessions`, and the Firestore and Storage rules and every Cloud Function refuse a session opened before that time,
  - disconnects Intervals.icu, because the app can't tell who connected it,
  - sets the version of the Health Data Consent to 0, so the app asks for it again. It doesn't delete the record, because the Garmin Connection ends and all Garmin data is deleted when the record disappears.

The Garmin Connection stays with its data. An athlete who didn't connect it can disconnect it in Settings.

Both functions accept only a Google account whose email is the account's own.

A session opened with the password gets no question. When the ID token can't be read, such as without a connection, the app opens and the question waits for the next launch.

### Considered and rejected

- **Removing the password without asking:** an athlete who set it would find it gone, and the app can't tell the two cases apart.
- **Deleting the account after "No":** a new `uid` locks a stranger out with less code, but one wrong tap would delete everything stored in the account, including Garmin Activities and Garmin Wellness.
- **Relying on revoked refresh tokens alone:** Firebase then refuses to refresh a session, but an ID token already issued works for up to an hour.

## Consequences

- After "No" the athlete connects Intervals.icu again and answers the Health Data Consent again.
- Each new integration has to decide what "No" does to its connection and its data, and its rules go through `isVerifiedOwner`. The private Garmin backend has to refuse ended sessions in its callables too.
- The session check costs one extra Firestore read per rules evaluation and per function call.
- Unlinking the password in Firebase Auth also drops the account's email, so the function sets it again.
- `setCustomUserClaims` replaces every claim, so a second custom claim has to be merged with this one.
- Deploy the functions, the Firestore rules and the Storage rules before the app. The Storage rules read Firestore, so the first deploy asks for a permission between the two services.
