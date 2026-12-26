import { isGarminDeviceName } from './garminAttribution';
import type {
  Bpm,
  IntervalsActivity,
  Meters,
  Rpm,
  Seconds,
  Watts,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import {
  type LocalDateString,
  addDays,
  fromLocalDateString,
  toLocalDateString,
} from './localDate';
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
  elapsedTimeSeconds?: Seconds;
  movingTimeSeconds?: Seconds;
  distanceMeters?: Meters;
  elevationGainMeters?: Meters;
  averagePowerWatts?: Watts;
  averageHeartRateBpm?: Bpm;
  maxHeartRateBpm?: Bpm;
  averageCadenceRpm?: Rpm;
  routePath?: string;
}

export const GARMIN_MATCH_FIELDS = [
  'id',
  'start_date_local',
  'name',
  'type',
  'source',
  'external_id',
  'device_name',
] as const satisfies readonly (keyof IntervalsActivity)[];

export type GarminMatchableActivity = Pick<
  IntervalsActivity,
  (typeof GARMIN_MATCH_FIELDS)[number]
>;

const MATCH_WINDOW_SECONDS = 120;

const MATCHING_REACH_DAYS = 1;

export interface GarminMatchingRange {
  oldest: LocalDateString;
  newest: LocalDateString;
}

export function padForGarminMatching({
  oldest,
  newest,
}: GarminMatchingRange): GarminMatchingRange {
  return {
    oldest: shiftDays(oldest, -MATCHING_REACH_DAYS),
    newest: shiftDays(newest, MATCHING_REACH_DAYS),
  };
}

function shiftDays(date: LocalDateString, days: number): LocalDateString {
  return toLocalDateString(addDays(fromLocalDateString(date), days));
}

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
  const matches = matchWithheldActivities(
    activities.filter(isWithheldFromGarminConnect),
    garminActivities,
  );
  const uploadStarts = activities
    .filter(isRecordedOnGarminAndShared)
    .map(({ start_date_local }) => start_date_local);

  return new Map(
    [...matches].map(([withheldId, garmin]) => {
      const uploadedByHand = uploadStarts.some(
        start =>
          secondsApart(start, garmin.startDateLocal) <= MATCH_WINDOW_SECONDS,
      );

      return [withheldId, uploadedByHand ? UPLOADED_BY_HAND : garmin];
    }),
  );
}

function isRecordedOnGarminAndShared(
  activity: GarminMatchableActivity,
): boolean {
  return isSharedActivity(activity) && isGarminDeviceName(activity.device_name);
}

function matchWithheldActivities(
  withheldActivities: readonly GarminMatchableActivity[],
  garminActivities: readonly GarminActivity[],
): Map<string, GarminActivity> {
  const matches = new Map<string, GarminActivity>();
  const byStartTime: GarminActivity[] = [];

  for (const garmin of garminActivities) {
    const withheld = withheldActivities.find(candidate =>
      carriesGarminId(candidate, garmin),
    );

    if (withheld) matches.set(withheld.id, garmin);
    else byStartTime.push(garmin);
  }

  const unmatchedWithheld = withheldActivities.filter(
    withheld => !matches.has(withheld.id),
  );
  const claims = new Map<GarminMatchableActivity, GarminActivity[]>();

  for (const garmin of byStartTime) {
    const withheld = nearest(unmatchedWithheld, ({ start_date_local }) =>
      secondsApart(start_date_local, garmin.startDateLocal),
    );

    if (withheld)
      claims.set(withheld, [...(claims.get(withheld) ?? []), garmin]);
  }

  for (const [withheld, claimants] of claims) {
    const garmin = nearest(claimants, ({ startDateLocal }) =>
      secondsApart(withheld.start_date_local, startDateLocal),
    );

    if (garmin) matches.set(withheld.id, garmin);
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

function isWithheldFromGarminConnect(
  activity: GarminMatchableActivity,
): boolean {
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
  withheld: Activity,
  garmin: GarminActivity,
): Activity {
  return {
    ...withheld,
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
