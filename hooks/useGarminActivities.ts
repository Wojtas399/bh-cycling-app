import { useMemo, useSyncExternalStore } from 'react';

import { useGarminConnection } from './useGarminConnection';
import { useHealthDataConsent } from './useHealthDataConsent';
import type { CalendarRange } from '@/lib/calendarItems';
import { subscribeToNothing } from '@/lib/externalStore';
import { auth, firestore } from '@/lib/firebase';
import { garminActivitiesCollectionPath } from '@/lib/firestorePaths';
import type { GarminActivity } from '@/lib/garminMatching';
import {
  type LocalDateString,
  addDays,
  fromLocalDateString,
  toLocalDateString,
} from '@/lib/localDate';
import * as v from 'valibot';

const NO_GARMIN_ACTIVITIES: readonly GarminActivity[] = [];

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/;

const metric = v.optional(v.pipe(v.number(), v.finite()));

const garminActivitySchema = v.object({
  startDateLocal: v.pipe(v.string(), v.regex(LOCAL_DATE_TIME)),
  sport: v.string(),
  name: v.string(),
  deviceName: v.optional(v.string()),
  elapsedTimeSeconds: metric,
  movingTimeSeconds: metric,
  distanceMeters: metric,
  elevationGainMeters: metric,
  averagePowerWatts: metric,
  averageHeartRateBpm: metric,
  maxHeartRateBpm: metric,
  averageCadenceRpm: metric,
  routePath: v.optional(v.string()),
});

interface GarminActivitiesStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => readonly GarminActivity[];
}

interface GarminActivityDoc {
  id: string;
  data: () => unknown;
}

function toGarminActivities(
  docs: readonly GarminActivityDoc[],
): readonly GarminActivity[] {
  const activities = docs.flatMap(doc => {
    const parsed = v.safeParse(garminActivitySchema, doc.data());

    return parsed.success ? [{ id: doc.id, ...parsed.output }] : [];
  });

  return activities.length > 0 ? activities : NO_GARMIN_ACTIVITIES;
}

function shiftDays(date: LocalDateString, days: number): LocalDateString {
  return toLocalDateString(addDays(fromLocalDateString(date), days));
}

function createGarminActivitiesStore(
  uid: string | undefined,
  range: CalendarRange | null,
): GarminActivitiesStore {
  if (!uid || !range) {
    return {
      subscribe: subscribeToNothing,
      getSnapshot: () => NO_GARMIN_ACTIVITIES,
    };
  }

  let activities = NO_GARMIN_ACTIVITIES;

  return {
    getSnapshot: () => activities,
    subscribe: onChange =>
      firestore()
        .collection(garminActivitiesCollectionPath(uid))
        .where('startDateLocal', '>=', shiftDays(range.oldest, -1))
        .where('startDateLocal', '<', shiftDays(range.newest, 2))
        .onSnapshot(snapshot => {
          activities = toGarminActivities(snapshot?.docs ?? []);
          onChange();
        }),
  };
}

export function useGarminActivities(
  range: CalendarRange | null,
): readonly GarminActivity[] {
  const consent = useHealthDataConsent();
  const connection = useGarminConnection();
  const uid = auth().currentUser?.uid;
  const readsGarmin =
    range !== null &&
    !consent.loading &&
    consent.hasCurrentRecord &&
    connection.status === 'connected';
  const oldest = readsGarmin ? range.oldest : null;
  const newest = readsGarmin ? range.newest : null;
  const store = useMemo(
    () =>
      createGarminActivitiesStore(
        uid,
        oldest !== null && newest !== null ? { oldest, newest } : null,
      ),
    [uid, oldest, newest],
  );

  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
