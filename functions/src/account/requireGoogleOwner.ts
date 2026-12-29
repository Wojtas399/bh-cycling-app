import { requireVerifiedCaller } from '../requireVerifiedCaller';
import type { UserRecord } from 'firebase-admin/auth';
import { getAuth } from 'firebase-admin/auth';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';

export async function requireGoogleOwner(
  request: CallableRequest<unknown>,
): Promise<UserRecord> {
  const { uid, token } = await requireVerifiedCaller(request);

  if (token.firebase.sign_in_provider === 'google.com') {
    const user = await getAuth().getUser(uid);

    if (hasGoogleAccountOfItsOwnEmail(user)) return user;
  }

  throw new HttpsError(
    'permission-denied',
    "Only a Google sign-in with the account's own email can answer for the password.",
  );
}

function hasGoogleAccountOfItsOwnEmail({
  email,
  providerData,
}: UserRecord): boolean {
  const google = providerData.find(
    ({ providerId }) => providerId === 'google.com',
  );

  return !!email && google?.email?.toLowerCase() === email.toLowerCase();
}
