import { revokeIntervalsToken } from '../intervals/revokeToken';
import { requireVerifiedCaller } from '../requireVerifiedCaller';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';

const MAX_AUTH_AGE_SECONDS = 5 * 60;

export async function deleteAccountHandler(
  request: CallableRequest<unknown>,
): Promise<{ success: true }> {
  const caller = await requireVerifiedCaller(request);

  requireRecentSignIn(caller);

  const { uid } = caller;

  await revokeIntervalsToken(uid);

  const db = getFirestore();

  await db.recursiveDelete(db.doc(`users/${uid}`));

  await deleteAuthUserUnlessGone(uid);

  return { success: true };
}

function requireRecentSignIn(auth: NonNullable<CallableRequest['auth']>) {
  const authTime = auth.token.auth_time;

  if (
    typeof authTime !== 'number' ||
    Date.now() / 1000 - authTime > MAX_AUTH_AGE_SECONDS
  ) {
    throw new HttpsError(
      'failed-precondition',
      'Recent sign-in required. Re-authenticate and try again.',
    );
  }
}

async function deleteAuthUserUnlessGone(uid: string) {
  try {
    await getAuth().deleteUser(uid);
  } catch (error) {
    if (!isUserNotFound(error)) {
      throw error;
    }
  }
}

function isUserNotFound(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 'auth/user-not-found'
  );
}
