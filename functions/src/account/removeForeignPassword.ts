import {
  endedSessionsDocPath,
  healthDataConsentDocPath,
  intervalsIntegrationDocPath,
} from '../firestorePaths';
import { revokeIntervalsToken } from '../intervals/revokeToken';
import { requireGoogleOwner } from './requireGoogleOwner';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { randomBytes } from 'node:crypto';

const CONSENT_VERSION_THAT_ASKS_AGAIN_BUT_KEEPS_GARMIN_DATA = 0;

export async function removeForeignPasswordHandler(
  request: CallableRequest<unknown>,
): Promise<{ success: true }> {
  const { uid, email, providerData } = await requireGoogleOwner(request);
  const foreignProviders = providerData
    .map(({ providerId }) => providerId)
    .filter(id => id !== 'google.com' && id !== 'password');

  await getAuth().updateUser(uid, {
    password: randomBytes(32).toString('base64url'),
    providersToUnlink: foreignProviders,
  });
  await getAuth().revokeRefreshTokens(uid);
  await revokeIntervalsToken(uid);
  await endSessionsAndDisconnect(uid);
  await unlinkPasswordButKeepEmail(uid, email);

  return { success: true };
}

async function endSessionsAndDisconnect(uid: string): Promise<void> {
  const db = getFirestore();
  const consentDoc = db.doc(healthDataConsentDocPath(uid));
  const batch = db
    .batch()
    .set(db.doc(endedSessionsDocPath(uid)), {
      endedAtSeconds: Math.floor(Date.now() / 1000),
    })
    .delete(db.doc(intervalsIntegrationDocPath(uid)));

  if ((await consentDoc.get()).exists) {
    batch.update(consentDoc, {
      consentVersion: CONSENT_VERSION_THAT_ASKS_AGAIN_BUT_KEEPS_GARMIN_DATA,
    });
  }

  await batch.commit();
}

async function unlinkPasswordButKeepEmail(
  uid: string,
  email: string | undefined,
): Promise<void> {
  await getAuth().updateUser(uid, { providersToUnlink: ['password'] });
  await getAuth().updateUser(uid, { email, emailVerified: true });
}
