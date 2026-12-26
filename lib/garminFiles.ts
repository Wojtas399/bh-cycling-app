import { storage } from './firebase';
import { garminKeys } from './garminQueries';
import type { LatLng } from './intervalsApi';
import { type Route, toRoute } from './route';
import { queryOptions, skipToken } from '@tanstack/react-query';
import * as v from 'valibot';

export type GarminFileProblem =
  | 'outsideAthleteFolder'
  | 'refusedByServer'
  | 'malformed';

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

async function downloadGarminJson(
  uid: string,
  path: string,
  signal: AbortSignal,
): Promise<unknown> {
  if (!isInAthleteGarminFolder(path, uid)) {
    throw new GarminFileError('outsideAthleteFolder');
  }

  const url = await storage().ref(path).getDownloadURL();
  const response = await fetch(url, { signal });

  if (!response.ok) throw new GarminFileError('refusedByServer');

  try {
    return await response.json();
  } catch {
    throw new GarminFileError('malformed');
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
