import { createListeners } from './externalStore';
import { firestore } from './firebase';
import { ignoreFailure } from './ignoreFailure';
import { File, Paths } from 'expo-file-system';

const LONGEST_STARTUP_WAIT_MS = 3000;

function garminDataMayBeCachedMarker(): File {
  return new File(Paths.document, 'garmin-data-may-be-in-firestore-cache');
}

function cacheClearDueMarker(): File {
  return new File(Paths.document, 'firestore-cache-clear-due');
}

function setMarker(marker: File): void {
  if (!marker.exists) marker.create();
}

function removeMarker(marker: File): void {
  if (marker.exists) marker.delete();
}

function markDueIfGarminSeen(): void {
  if (garminDataMayBeCachedMarker().exists) setMarker(cacheClearDueMarker());
}

export function noteGarminConnection(connected: boolean): void {
  ignoreFailure(() =>
    connected
      ? setMarker(garminDataMayBeCachedMarker())
      : markDueIfGarminSeen(),
  );
}

export function markCacheClearDueIfGarminSeen(): void {
  ignoreFailure(markDueIfGarminSeen);
}

let ready = false;
const readyListeners = createListeners();

export function isFirestoreReady(): boolean {
  return ready;
}

export const subscribeFirestoreReady = readyListeners.subscribe;

function setReady(value: boolean): void {
  if (ready === value) return;

  ready = value;
  readyListeners.notify();
}

async function clearIfDue(): Promise<void> {
  if (!cacheClearDueMarker().exists) return;

  removeMarker(garminDataMayBeCachedMarker());
  await firestore().clearPersistence();
  removeMarker(cacheClearDueMarker());
}

function settledOrTimedOut(work: Promise<void>, ms: number): Promise<void> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timedOut = new Promise<void>(resolve => {
    timer = setTimeout(resolve, ms);
  });

  return Promise.race([work, timedOut]).finally(() => clearTimeout(timer));
}

export async function startFirestoreCacheClear(): Promise<void> {
  setReady(false);
  await settledOrTimedOut(ignoreFailure(clearIfDue), LONGEST_STARTUP_WAIT_MS);
  setReady(true);
}
