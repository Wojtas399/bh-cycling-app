import { useMemo, useState, useSyncExternalStore } from 'react';

import { useGarminReadGate } from './useGarminReadGate';
import type { CalendarRange } from '@/lib/calendarItems';
import { subscribeToNothing } from '@/lib/externalStore';
import { auth, firestore } from '@/lib/firebase';
import { garminWellnessCollectionPath } from '@/lib/firestorePaths';
import type { GarminWellnessDay } from '@/lib/garminWellness';
import * as v from 'valibot';

const NO_GARMIN_WELLNESS: readonly GarminWellnessDay[] = [];

const LOCAL_DATE = /^\d{4}-\d{2}-\d{2}$/;

const value = v.optional(v.pipe(v.number(), v.finite()));

const garminWellnessSchema = v.object({
  sleepSeconds: value,
  hrvMilliseconds: value,
  restingHeartRateBpm: value,
});

interface GarminWellnessStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => readonly GarminWellnessDay[] | null;
}

interface GarminWellnessDoc {
  id: string;
  data: () => unknown;
}

function toGarminWellness(
  docs: readonly GarminWellnessDoc[],
): readonly GarminWellnessDay[] {
  const days = docs.flatMap(doc => {
    const parsed = v.safeParse(garminWellnessSchema, doc.data());

    return parsed.success && LOCAL_DATE.test(doc.id)
      ? [{ date: doc.id, ...parsed.output }]
      : [];
  });

  return days.length > 0 ? days : NO_GARMIN_WELLNESS;
}

function createGarminWellnessStore(
  uid: string | undefined,
  range: CalendarRange | null,
): GarminWellnessStore {
  if (!uid || !range) {
    return {
      subscribe: subscribeToNothing,
      getSnapshot: () => NO_GARMIN_WELLNESS,
    };
  }

  let days: readonly GarminWellnessDay[] | null = null;

  return {
    getSnapshot: () => days,
    subscribe: onChange =>
      firestore()
        .collection(garminWellnessCollectionPath(uid))
        .where(firestore.FieldPath.documentId(), '>=', range.oldest)
        .where(firestore.FieldPath.documentId(), '<=', range.newest)
        .onSnapshot(snapshot => {
          days = toGarminWellness(snapshot?.docs ?? []);
          onChange();
        }),
  };
}

export function useGarminWellness(
  range: CalendarRange | null,
): readonly GarminWellnessDay[] {
  const gate = useGarminReadGate();
  const uid = auth().currentUser?.uid;
  const readsGarmin = range !== null && gate === 'open';
  const oldest = readsGarmin ? range.oldest : null;
  const newest = readsGarmin ? range.newest : null;
  const store = useMemo(
    () =>
      createGarminWellnessStore(
        uid,
        oldest !== null && newest !== null ? { oldest, newest } : null,
      ),
    [uid, oldest, newest],
  );

  const loaded = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const [lastLoaded, setLastLoaded] = useState(NO_GARMIN_WELLNESS);

  if (loaded !== null && loaded !== lastLoaded) setLastLoaded(loaded);

  return loaded ?? lastLoaded;
}
