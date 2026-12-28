import { requireVerifiedCaller } from '../requireVerifiedCaller';
import { getAuth } from 'firebase-admin/auth';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';

export async function confirmPasswordHandler(
  request: CallableRequest<unknown>,
): Promise<{ success: true }> {
  const { uid, token } = requireVerifiedCaller(request);

  if (token.firebase.sign_in_provider !== 'google.com') {
    throw new HttpsError(
      'permission-denied',
      'Only a Google sign-in can confirm the password.',
    );
  }

  await getAuth().setCustomUserClaims(uid, { passwordConfirmed: true });

  return { success: true };
}
