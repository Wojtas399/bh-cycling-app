import { useState, useSyncExternalStore } from 'react';

import { auth, firestore } from '@/lib/firebase';
import { preferencesDocPath } from '@/lib/firestorePaths';

interface StoredPreferences {
  loading: boolean;
  weightEnabled: boolean;
}

export interface Preferences extends StoredPreferences {
  setWeightEnabled: (enabled: boolean) => void;
}

const LOADING: StoredPreferences = { loading: true, weightEnabled: false };

interface PreferencesStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => StoredPreferences;
}

function createPreferencesStore(uid: string): PreferencesStore {
  const state = LOADING;

  return {
    getSnapshot: () => state,
    subscribe: () =>
      firestore()
        .doc(preferencesDocPath(uid))
        .onSnapshot(() => {}),
  };
}

export function usePreferences(): Preferences {
  const [store] = useState(() =>
    createPreferencesStore(auth().currentUser?.uid ?? ''),
  );
  const stored = useSyncExternalStore(store.subscribe, store.getSnapshot);

  return { ...stored, setWeightEnabled: () => {} };
}
