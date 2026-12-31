import { endedSessionsDocPath } from './firestorePaths';
import { getFirestore } from 'firebase-admin/firestore';
import type { CallableRequest } from 'firebase-functions/v2/https';
import { HttpsError } from 'firebase-functions/v2/https';
import * as v from 'valibot';

type Caller = NonNullable<CallableRequest['auth']>;

const endedSessionsSchema = v.object({ endedAtSeconds: v.number() });

export async function requireVerifiedCaller(
  request: CallableRequest<unknown>,
): Promise<Caller> {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in required.');
  }

  if (request.auth.token.email_verified !== true) {
    throw new HttpsError('permission-denied', 'Verified email required.');
  }

  if (await isSessionEnded(request.auth)) {
    throw new HttpsError('unauthenticated', 'This session has ended.');
  }

  return request.auth;
}

async function isSessionEnded({ uid, token }: Caller): Promise<boolean> {
  const snapshot = await getFirestore().doc(endedSessionsDocPath(uid)).get();

  if (!snapshot.exists) return false;

  const { endedAtSeconds } = v.parse(endedSessionsSchema, snapshot.data());

  return !(token.auth_time > endedAtSeconds);
}
