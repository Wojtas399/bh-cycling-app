import { endSessionOfEarlierInstall } from '@/lib/earlierInstallSession';
import { createListeners } from '@/lib/externalStore';
import { auth } from '@/lib/firebase';
import { ignoreFailure } from '@/lib/ignoreFailure';
import {
  canSignInWithPasswordAndGoogle,
  hasUnconfirmedPassword,
} from '@/lib/unconfirmedPassword';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';

export type AuthState =
  | 'unknown'
  | 'signedOut'
  | 'unverified'
  | 'passwordUnconfirmed'
  | 'verified';

let state: AuthState = 'unknown';

function followUserThroughReloads(
  onUser: (user: FirebaseAuthTypes.User | null) => void,
): () => void {
  return auth().onUserChanged(onUser);
}

function passwordStateOrVerifiedWhenOffline(
  user: FirebaseAuthTypes.User,
): Promise<AuthState> {
  return hasUnconfirmedPassword(user).then(
    unconfirmed => (unconfirmed ? 'passwordUnconfirmed' : 'verified'),
    () => 'verified',
  );
}

const listeners = createListeners(() => {
  let stopFollowing: (() => void) | undefined;
  let stopped = false;

  void ignoreFailure(endSessionOfEarlierInstall).then(() => {
    if (stopped) return;

    let latestUser: FirebaseAuthTypes.User | null = null;

    function settleOn(next: AuthState) {
      state = next;
      listeners.notify();
    }

    stopFollowing = followUserThroughReloads(user => {
      latestUser = user;

      if (!user) return settleOn('signedOut');

      if (!user.emailVerified) return settleOn('unverified');

      if (!canSignInWithPasswordAndGoogle(user)) return settleOn('verified');

      void passwordStateOrVerifiedWhenOffline(user).then(next => {
        if (!stopped && latestUser === user) settleOn(next);
      });
    });
  });

  return () => {
    stopped = true;
    stopFollowing?.();
    state = 'unknown';
  };
});

export const subscribeToAuthState = listeners.subscribe;

export function getAuthState(): AuthState {
  return state;
}
