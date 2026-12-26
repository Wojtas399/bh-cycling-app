import { useState, useSyncExternalStore } from 'react';

import { subscribeToNothing } from '@/lib/externalStore';
import { auth, firestore } from '@/lib/firebase';
import { GARMIN_FEATURE_SWITCH_DOC_PATH } from '@/lib/firestorePaths';
import type { GarminFeatureSwitch } from '@/lib/garminConnection';
import * as v from 'valibot';

const OFF: GarminFeatureSwitch = { loading: false, enabled: false };

const LOADING: GarminFeatureSwitch = { loading: true, enabled: false };

const featureSwitchSchema = v.object({ enabled: v.boolean() });

interface FeatureSwitchStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => GarminFeatureSwitch;
}

function createFeatureSwitchStore(uid: string | undefined): FeatureSwitchStore {
  if (!uid) {
    return { subscribe: subscribeToNothing, getSnapshot: () => OFF };
  }

  let state = LOADING;

  return {
    getSnapshot: () => state,
    subscribe: onChange =>
      firestore()
        .doc(GARMIN_FEATURE_SWITCH_DOC_PATH)
        .onSnapshot(snapshot => {
          const parsed = v.safeParse(featureSwitchSchema, snapshot?.data());

          state = parsed.success
            ? { loading: false, enabled: parsed.output.enabled }
            : OFF;
          onChange();
        }),
  };
}

export function useGarminFeatureSwitch(): GarminFeatureSwitch {
  const [store] = useState(() =>
    createFeatureSwitchStore(auth().currentUser?.uid),
  );

  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
