import { isGarminDeviceName } from './garminAttribution';
import type { IntervalsActivity } from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import {
  type LocalDateTimeString,
  secondsBetweenLocalDateTimes,
} from './localDateTime';
import { entries, fromEntries } from './typed';
import {
  isSharedActivity,
  isWithheldActivity,
  sourceKind,
} from './withheldActivity';

export interface GarminActivity {
  id: string;
  startDateLocal: LocalDateTimeString;
  sport: string;
  name: string;
  deviceName?: string;
  elapsedTimeSeconds?: number;
  movingTimeSeconds?: number;
  distanceMeters?: number;
  elevationGainMeters?: number;
  averagePowerWatts?: number;
  averageHeartRateBpm?: number;
  maxHeartRateBpm?: number;
  averageCadenceRpm?: number;
  routePath?: string;
}

export type GarminMatchableActivity = Pick<
  IntervalsActivity,
  | 'id'
  | 'start_date_local'
  | 'name'
  | 'type'
  | 'source'
  | 'external_id'
  | 'device_name'
>;

const MATCH_WINDOW_SECONDS = 120;

export function withGarminActivities<Activity extends GarminMatchableActivity>(
  activities: readonly Activity[],
  garminActivities: readonly GarminActivity[],
): Activity[] {
  const matches = garminMatches(activities, garminActivities);

  return activities.flatMap(activity => {
    const match = matches.get(activity.id);

    if (match === undefined) return [activity];

    return match === UPLOADED_BY_HAND
      ? []
      : [filledFromGarminActivity(activity, match)];
  });
}

export function matchedGarminActivity(
  activities: readonly GarminMatchableActivity[],
  garminActivities: readonly GarminActivity[],
  activityId: string,
): GarminActivity | null {
  const match = garminMatches(activities, garminActivities).get(activityId);

  return match === undefined || match === UPLOADED_BY_HAND ? null : match;
}

const UPLOADED_BY_HAND = 'uploadedByHand';

type GarminMatch = GarminActivity | typeof UPLOADED_BY_HAND;

function garminMatches(
  activities: readonly GarminMatchableActivity[],
  garminActivities: readonly GarminActivity[],
): Map<string, GarminMatch> {
  const matches = matchStubs(
    activities.filter(isGarminConnectStub),
    garminActivities,
  );
  const uploadStarts = activities
    .filter(isRecordedOnGarminAndShared)
    .map(({ start_date_local }) => start_date_local);

  return new Map(
    [...matches].map(([stubId, garmin]) => {
      const uploadedByHand = uploadStarts.some(
        start =>
          secondsApart(start, garmin.startDateLocal) <= MATCH_WINDOW_SECONDS,
      );

      return [stubId, uploadedByHand ? UPLOADED_BY_HAND : garmin];
    }),
  );
}

function isRecordedOnGarminAndShared(
  activity: GarminMatchableActivity,
): boolean {
  return isSharedActivity(activity) && isGarminDeviceName(activity.device_name);
}

function matchStubs(
  stubs: readonly GarminMatchableActivity[],
  garminActivities: readonly GarminActivity[],
): Map<string, GarminActivity> {
  const matches = new Map<string, GarminActivity>();
  const byStartTime: GarminActivity[] = [];

  for (const garmin of garminActivities) {
    const stub = stubs.find(candidate => carriesGarminId(candidate, garmin));

    if (stub) matches.set(stub.id, garmin);
    else byStartTime.push(garmin);
  }

  const unmatchedStubs = stubs.filter(stub => !matches.has(stub.id));
  const claims = new Map<GarminMatchableActivity, GarminActivity[]>();

  for (const garmin of byStartTime) {
    const stub = nearest(unmatchedStubs, ({ start_date_local }) =>
      secondsApart(start_date_local, garmin.startDateLocal),
    );

    if (stub) claims.set(stub, [...(claims.get(stub) ?? []), garmin]);
  }

  for (const [stub, claimants] of claims) {
    const garmin = nearest(claimants, ({ startDateLocal }) =>
      secondsApart(stub.start_date_local, startDateLocal),
    );

    if (garmin) matches.set(stub.id, garmin);
  }

  return matches;
}

function nearest<Candidate>(
  candidates: readonly Candidate[],
  distance: (candidate: Candidate) => number,
): Candidate | undefined {
  const inWindow = candidates
    .map(candidate => ({ candidate, seconds: distance(candidate) }))
    .filter(({ seconds }) => seconds <= MATCH_WINDOW_SECONDS)
    .sort((a, b) => a.seconds - b.seconds);
  const [first, second] = inWindow;

  return first && first.seconds !== second?.seconds
    ? first.candidate
    : undefined;
}

function secondsApart(a: LocalDateTimeString, b: LocalDateTimeString): number {
  return Math.abs(secondsBetweenLocalDateTimes(a, b));
}

function isGarminConnectStub(activity: GarminMatchableActivity): boolean {
  return (
    isWithheldActivity(activity) &&
    sourceKind(activity.source) === 'garminConnect'
  );
}

function carriesGarminId(
  { id, external_id }: GarminMatchableActivity,
  garmin: GarminActivity,
): boolean {
  return garmin.id === id || garmin.id === external_id;
}

function filledFromGarminActivity<Activity extends GarminMatchableActivity>(
  stub: Activity,
  garmin: GarminActivity,
): Activity {
  return {
    ...stub,
    name: garmin.name,
    type: garmin.sport,
    ...(garmin.deviceName !== undefined && { device_name: garmin.deviceName }),
    ...garminActivityMetrics(garmin),
  };
}

export function garminActivityMetrics(garmin: GarminActivity) {
  const metrics = {
    elapsed_time: garmin.elapsedTimeSeconds,
    moving_time: garmin.movingTimeSeconds,
    distance: garmin.distanceMeters,
    total_elevation_gain: garmin.elevationGainMeters,
    icu_average_watts: garmin.averagePowerWatts,
    average_heartrate: garmin.averageHeartRateBpm,
    max_heartrate: garmin.maxHeartRateBpm,
    average_cadence: garmin.averageCadenceRpm,
  } satisfies Partial<Record<keyof IntervalsActivity, number>>;

  return fromEntries(
    entries(metrics).flatMap(([field, value]) =>
      isFiniteNumber(value) ? [[field, value] as const] : [],
    ),
  );
}
