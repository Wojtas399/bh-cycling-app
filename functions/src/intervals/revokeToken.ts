import { intervalsIntegrationDocPath } from '../firestorePaths';
import { INTERVALS_TIMEOUT_MS } from './timeout';
import { intervalsIntegrationSchema } from './types';
import { getFirestore } from 'firebase-admin/firestore';
import * as v from 'valibot';

const storedTokenSchema = v.pick(intervalsIntegrationSchema, ['accessToken']);

const DISCONNECT_APP_URL = 'https://intervals.icu/api/v1/disconnect-app';

export async function revokeIntervalsToken(uid: string): Promise<void> {
  try {
    const snapshot = await getFirestore()
      .doc(intervalsIntegrationDocPath(uid))
      .get();

    if (!snapshot.exists) return;

    const tokenParse = v.safeParse(storedTokenSchema, snapshot.data());

    if (!tokenParse.success) {
      console.error(
        'Intervals.icu token revocation skipped: the integration document has no valid access token.',
      );

      return;
    }

    const { accessToken } = tokenParse.output;
    const response = await fetch(DISCONNECT_APP_URL, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${accessToken}` },
      signal: AbortSignal.timeout(INTERVALS_TIMEOUT_MS),
    });

    if (!response.ok && response.status !== 401) {
      console.error(
        `Intervals.icu token revocation failed with status ${response.status}.`,
      );
    }
  } catch (error) {
    console.error('Intervals.icu token revocation failed.', error);
  }
}
