import { requireGoogleOwner } from './requireGoogleOwner';
import { getAuth } from 'firebase-admin/auth';
import type { CallableRequest } from 'firebase-functions/v2/https';

export async function confirmPasswordHandler(
  request: CallableRequest<unknown>,
): Promise<{ success: true }> {
  const { uid } = await requireGoogleOwner(request);

  await getAuth().setCustomUserClaims(uid, { passwordConfirmed: true });

  return { success: true };
}
