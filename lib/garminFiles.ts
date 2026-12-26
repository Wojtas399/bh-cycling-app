import { storage } from './firebase';
import { garminKeys } from './garminQueries';
import { ignoreFailure } from './ignoreFailure';
import type { LatLng } from './intervalsApi';
import { type Route, toRoute } from './route';
import { queryOptions, skipToken } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { File, Paths } from 'expo-file-system';
import * as v from 'valibot';

export type GarminFileProblem = 'outsideAthleteFolder' | 'malformed';

export class GarminFileError extends Error {
  readonly problem: GarminFileProblem;

  constructor(problem: GarminFileProblem) {
    super(`The Garmin file could not be read: ${problem}.`);
    this.name = 'GarminFileError';
    this.problem = problem;
  }
}

const UNSAFE_SEGMENTS: ReadonlySet<string> = new Set(['', '.', '..']);

export function isInAthleteGarminFolder(path: string, uid: string): boolean {
  const [users, owner, collection, garminActivityId, ...file] = path.split('/');

  return (
    users === 'users' &&
    owner === uid &&
    collection === 'garminActivities' &&
    garminActivityId !== undefined &&
    file.length > 0 &&
    [garminActivityId, ...file].every(segment => !UNSAFE_SEGMENTS.has(segment))
  );
}

function rethrow(error: unknown): never {
  throw error;
}

async function downloadThroughStorageRules(
  path: string,
  file: File,
  signal: AbortSignal,
): Promise<void> {
  const download = storage().ref(path).writeToFile(file.uri);
  const finished = download.catch(rethrow);

  function cancelDownload() {
    ignoreFailure(() => download.cancel());
  }

  signal.addEventListener('abort', cancelDownload, { once: true });

  if (signal.aborted) cancelDownload();

  try {
    await finished;
  } finally {
    signal.removeEventListener('abort', cancelDownload);
  }
}

function deleteIfWritten(file: File): void {
  if (file.exists) file.delete();
}

async function downloadGarminJson(
  uid: string,
  path: string,
  signal: AbortSignal,
): Promise<unknown> {
  if (!isInAthleteGarminFolder(path, uid)) {
    throw new GarminFileError('outsideAthleteFolder');
  }

  const file = new File(Paths.cache, `garmin-${randomUUID()}.json`);

  try {
    await downloadThroughStorageRules(path, file, signal);

    const text = await file.text();

    try {
      return JSON.parse(text);
    } catch {
      throw new GarminFileError('malformed');
    }
  } finally {
    deleteIfWritten(file);
  }
}

const latLngSchema = v.tuple([v.number(), v.number()]);

const routeFileSchema = v.object({
  latlngs: v.array(v.nullable(latLngSchema)),
  bounds: v.optional(v.tuple([latLngSchema, latLngSchema])),
});

async function downloadGarminRoute(
  uid: string,
  path: string,
  signal: AbortSignal,
): Promise<Route | null> {
  const parsed = v.safeParse(
    routeFileSchema,
    await downloadGarminJson(uid, path, signal),
  );

  if (!parsed.success) throw new GarminFileError('malformed');

  const { latlngs, bounds } = parsed.output;
  const points: (LatLng | null)[] = latlngs;

  return toRoute({ latlngs: points, bounds });
}

const KEPT_ONLY_WHILE_SHOWN = 0;

export function garminRouteQueryOptions(
  uid: string | null,
  path: string | null,
) {
  return queryOptions({
    queryKey: garminKeys.route(uid, path),
    queryFn:
      uid !== null && path !== null
        ? ({ signal }) => downloadGarminRoute(uid, path, signal)
        : skipToken,
    staleTime: Infinity,
    gcTime: KEPT_ONLY_WHILE_SHOWN,
  });
}
