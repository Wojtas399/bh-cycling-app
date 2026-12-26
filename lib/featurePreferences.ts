import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { firestore } from '@/lib/firebase';
import { preferencesDocPath } from '@/lib/firestorePaths';

export interface FeaturePreferencesChange {
  weightEnabled?: boolean;
  wellnessEnabled?: boolean;
  declinedHealthDataConsentVersion?: number;
}

export async function storeFeaturePreferences(
  uid: string | undefined,
  change: FeaturePreferencesChange,
): Promise<void> {
  if (!uid) return;

  await firestore().doc(preferencesDocPath(uid)).set(change, { merge: true });
}

export function storeDeclinedHealthDataConsent(
  uid: string | undefined,
): Promise<void> {
  return storeFeaturePreferences(uid, {
    declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION,
  });
}
