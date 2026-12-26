import { GoogleSignin, auth } from './firebase';
import { markCacheClearDueIfGarminSeen } from './garminCacheClear';
import { setHealthDataConsentWithdrawn } from './healthDataConsentWithdrawalStore';
import { ignoreFailure } from './ignoreFailure';
import { setNeedsReconnect } from './intervalsReconnectStore';
import { queryClient } from './queryClient';

export async function signOutAndClear(): Promise<void> {
  markCacheClearDueIfGarminSeen();
  queryClient.clear();
  setNeedsReconnect(false);
  setHealthDataConsentWithdrawn(false);
  await ignoreFailure(() => GoogleSignin.signOut());
  await auth().signOut();
}
