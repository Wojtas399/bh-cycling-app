import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { subscribeToNothing } from '@/lib/externalStore';
import {
  storeDeclinedHealthDataConsent,
  storeFeaturePreferences,
} from '@/lib/featurePreferences';
import { auth, firestore } from '@/lib/firebase';
import { preferencesDocPath } from '@/lib/firestorePaths';
import { toast } from '@/lib/toast';
import { useMutation } from '@tanstack/react-query';
import * as v from 'valibot';

interface StoredPreferences {
  loading: boolean;
  weightEnabled: boolean;
  wellnessEnabled: boolean;
  declinedHealthDataConsentVersion: number | null;
}

export interface Preferences extends StoredPreferences {
  setWeightEnabled: (enabled: boolean) => void;
  setWellnessEnabled: (enabled: boolean) => void;
  declineHealthDataConsent: () => void;
}

const LOADING: StoredPreferences = {
  loading: true,
  weightEnabled: false,
  wellnessEnabled: false,
  declinedHealthDataConsentVersion: null,
};

const NOT_SET: StoredPreferences = {
  loading: false,
  weightEnabled: false,
  wellnessEnabled: true,
  declinedHealthDataConsentVersion: null,
};

const preferencesSchema = v.object({
  weightEnabled: v.optional(v.boolean(), NOT_SET.weightEnabled),
  wellnessEnabled: v.optional(v.boolean(), NOT_SET.wellnessEnabled),
  declinedHealthDataConsentVersion: v.optional(
    v.nullable(v.pipe(v.number(), v.integer())),
    NOT_SET.declinedHealthDataConsentVersion,
  ),
});

interface PreferencesStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => StoredPreferences;
}

function createPreferencesStore(uid: string | undefined): PreferencesStore {
  if (!uid) {
    return { subscribe: subscribeToNothing, getSnapshot: () => NOT_SET };
  }

  let state = LOADING;

  return {
    getSnapshot: () => state,
    subscribe: onChange =>
      firestore()
        .doc(preferencesDocPath(uid))
        .onSnapshot(snapshot => {
          const parsed = v.safeParse(preferencesSchema, snapshot?.data());

          state = parsed.success
            ? { loading: false, ...parsed.output }
            : NOT_SET;
          onChange();
        }),
  };
}

export function usePreferences(): Preferences {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'settings.features',
  });
  const { t: tConsent } = useTranslation(undefined, {
    keyPrefix: 'intervals.healthDataConsentPrompt',
  });
  const [uid] = useState(() => auth().currentUser?.uid);
  const [store] = useState(() => createPreferencesStore(uid));
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const storeWeightEnabled = useMutation({
    mutationFn: (weightEnabled: boolean) =>
      storeFeaturePreferences(uid, { weightEnabled }),
    onError: () => toast.error(t('weight.saveError')),
  });
  const storeWellnessEnabled = useMutation({
    mutationFn: (wellnessEnabled: boolean) =>
      storeFeaturePreferences(uid, { wellnessEnabled }),
    onError: () => toast.error(t('wellness.saveError')),
  });
  const storeDeclined = useMutation({
    mutationFn: () => storeDeclinedHealthDataConsent(uid),
    onSuccess: () => toast.success(tConsent('declined')),
    onError: () => toast.error(tConsent('declineError')),
  });

  return {
    ...stored,
    setWeightEnabled: storeWeightEnabled.mutate,
    setWellnessEnabled: storeWellnessEnabled.mutate,
    declineHealthDataConsent: () => storeDeclined.mutate(),
  };
}
