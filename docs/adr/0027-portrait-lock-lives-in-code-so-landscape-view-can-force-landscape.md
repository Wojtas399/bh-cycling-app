# The portrait lock lives in code, so Landscape View can force landscape

## Status

Accepted

## Context

The app has always been portrait only, locked by `orientation: 'portrait'` in `app.config.ts`. Landscape View opens the Fitness chart, the Weight chart or the large profile card across the whole screen turned sideways. Athletes keep the system rotation lock on, and they should still get Landscape View from its expand button. A config lock can't do that: the OS never turns an app to an orientation its Info.plist or manifest leaves out.

## Decision

- The native config allows every orientation. The app locks itself to portrait in code at startup, with `expo-screen-orientation`.
- Landscape View locks to either landscape on entry, whatever the rotation lock says, and follows the sensor between the two. Portrait isn't allowed there: turning the phone upright changes nothing. The athlete leaves only through the close button, or Android's back gesture, and the app locks back to portrait.
- iPad behaves the same as a phone.

### Considered and rejected

- **Rotating the phone opens Landscape View:** the most natural gesture and no button on the cards, but it does nothing while the rotation lock is on, so the feature would depend on a system setting.
- **Both rotation and a button:** two ways in and two sets of behaviour to test, for little gain over the button alone.
- **Leaving Landscape View when the phone turns upright:** handy, but it can't work while the rotation lock is on, so leaving would also depend on the system setting.

## Consequences

- The config no longer tells the truth on its own: Info.plist and the manifest allow landscape, but the app runs in portrait. Removing the code lock would turn the whole app.
- Adding `expo-screen-orientation` and changing the orientation config changes the native fingerprint (ADR 0023), so Landscape View needs a store build and can't ship over the air.
- In an iPadOS window, as in Stage Manager, the system may ignore the lock. Landscape View then takes the window's shape, so its layout fills the space it gets and doesn't assume landscape.
