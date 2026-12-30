import {
  garminConnectionDocPath,
  garminWellnessCollectionPath,
} from '../../lib/firestorePaths.ts';
import type { SeedGarmin } from './seedPlan.ts';
import {
  applicationDefault,
  deleteApp,
  initializeApp,
} from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';

export async function seedGarmin(
  garmin: SeedGarmin,
  { projectId, email }: { projectId: string; email: string },
): Promise<string> {
  const app = initializeApp(
    { credential: applicationDefault(), projectId },
    'e2e-garmin-seed',
  );

  try {
    const { uid } = await getAuth(app).getUserByEmail(email);
    const firestore = getFirestore(app);
    const wellness = firestore.collection(garminWellnessCollectionPath(uid));
    const earlierDays = await wellness.listDocuments();
    const batch = firestore.batch();

    for (const day of earlierDays) batch.delete(day);

    batch.set(firestore.doc(garminConnectionDocPath(uid)), {
      state: 'connected',
      connectedAt: Timestamp.fromDate(garmin.connectedAt),
    });
    batch.set(wellness.doc(garmin.wellness.date), garmin.wellness.values);
    await batch.commit();

    const values = Object.entries(garmin.wellness.values)
      .map(([field, value]) => `${field} ${value}`)
      .join(', ');

    return `connected Garmin on ${projectId} since ${garmin.connectedAt.toISOString()}, deleted ${earlierDays.length} earlier Garmin Wellness day(s) and wrote Garmin Wellness on ${garmin.wellness.date}: ${values}`;
  } finally {
    await deleteApp(app);
  }
}
