import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';

export function requireVerifiedCaller(
  request: CallableRequest<unknown>,
): NonNullable<CallableRequest['auth']> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  if (request.auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Verified email required.');
  }

  return request.auth;
}
