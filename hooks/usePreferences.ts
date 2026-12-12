import { useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';

import { subscribeToNothing } from '@/lib/externalStore';
import { auth, firestore } from '@/lib/firebase';
import { preferencesDocPath } from '@/lib/firestorePaths';
import { toast } from '@/lib/toast';
import { useMutation } from '@tanstack/react-query';
import * as v from 'valibot';

interface StoredPreferences {
  loading: boolean;
  weightEnabled: boolean;
}

export interface Preferences extends StoredPreferences {
  setWeightEnabled: (enabled: boolean) => void;
}

const LOADING: StoredPreferences = { loading: true, weightEnabled: false };

const NOT_SET: StoredPreferences = { loading: false, weightEnabled: false };

const preferencesSchema = v.object({ weightEnabled: v.boolean() });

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
            ? { loading: false, weightEnabled: parsed.output.weightEnabled }
            : NOT_SET;
          onChange();
        }),
  };
}

export function usePreferences(): Preferences {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'settings.features.weight',
  });
  const [uid] = useState(() => auth().currentUser?.uid);
  const [store] = useState(() => createPreferencesStore(uid));
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot);
  const storeWeightEnabled = useMutation({
    mutationFn: async (weightEnabled: boolean) => {
      if (!uid) return;

      await firestore().doc(preferencesDocPath(uid)).set({ weightEnabled });
    },
    onError: () => toast.error(t('saveError')),
  });

  return { ...stored, setWeightEnabled: storeWeightEnabled.mutate };
}
