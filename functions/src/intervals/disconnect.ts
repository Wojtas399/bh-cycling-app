import {
  healthDataConsentDocPath,
  intervalsIntegrationDocPath,
} from '../firestorePaths';
import { requireVerifiedCaller } from '../requireVerifiedCaller';
import { revokeIntervalsToken } from './revokeToken';
import { getFirestore } from 'firebase-admin/firestore';
import type { CallableRequest } from 'firebase-functions/v2/https';

export async function disconnectIntervalsHandler(
  request: CallableRequest<unknown>,
): Promise<{ success: true }> {
  const { uid } = await requireVerifiedCaller(request);

  await revokeIntervalsToken(uid);

  const db = getFirestore();

  await db
    .batch()
    .delete(db.doc(intervalsIntegrationDocPath(uid)))
    .delete(db.doc(healthDataConsentDocPath(uid)))
    .commit();

  return { success: true };
}
