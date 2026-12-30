import { useState, useSyncExternalStore } from 'react';

import { subscribeToNothing } from '@/lib/externalStore';
import { auth, firestore } from '@/lib/firebase';
import { garminConnectionDocPath } from '@/lib/firestorePaths';
import { noteGarminConnection } from '@/lib/garminCacheClear';
import type { GarminConnection } from '@/lib/garminConnection';
import { toLocalDateString } from '@/lib/localDate';
import * as v from 'valibot';

const NOT_CONNECTED: GarminConnection = { status: 'notConnected' };

const LOADING: GarminConnection = { status: 'loading' };

const firestoreTimestampSchema = v.object({ seconds: v.number() });

const connectionDocSchema = v.variant('state', [
  v.object({
    state: v.literal('connected'),
    connectedAt: firestoreTimestampSchema,
    partialPermissions: v.optional(v.boolean(), false),
  }),
  v.object({ state: v.literal('endedInGarmin') }),
]);

type ConnectionDoc = v.InferOutput<typeof connectionDocSchema>;

function toGarminConnection(doc: ConnectionDoc): GarminConnection {
  switch (doc.state) {
    case 'connected':
      return {
        status: 'connected',
        connectedOn: toLocalDateString(
          new Date(doc.connectedAt.seconds * 1000),
        ),
        partialPermissions: doc.partialPermissions,
      };
    case 'endedInGarmin':
      return { status: 'endedInGarmin' };
  }
}

interface ConnectionStore {
  subscribe: (onChange: () => void) => () => void;
  getSnapshot: () => GarminConnection;
}

function createConnectionStore(uid: string | undefined): ConnectionStore {
  if (!uid) {
    return { subscribe: subscribeToNothing, getSnapshot: () => NOT_CONNECTED };
  }

  let state = LOADING;

  return {
    getSnapshot: () => state,
    subscribe: onChange =>
      firestore()
        .doc(garminConnectionDocPath(uid))
        .onSnapshot(snapshot => {
          const parsed = v.safeParse(connectionDocSchema, snapshot?.data());

          state = parsed.success
            ? toGarminConnection(parsed.output)
            : NOT_CONNECTED;
          noteGarminConnection(state.status === 'connected');
          onChange();
        }),
  };
}

export function useGarminConnection(): GarminConnection {
  const [store] = useState(() =>
    createConnectionStore(auth().currentUser?.uid),
  );

  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
