import {
  ACTIVITY_METRIC_FIELD_NAMES,
  type ActivityHeartRateField,
  type ActivityMetric,
  summariseActivity,
  withHeartRateFields,
} from './activitySummary';
import { garminDevice, isGarminDeviceName } from './garminAttribution';
import {
  GARMIN_MATCH_FIELDS,
  type GarminActivity,
  type GarminMatchableActivity,
  garminActivityMetrics,
  matchedGarminActivity,
} from './garminMatching';
import type {
  IntervalsActivity,
  IntervalsActivityInterval,
  IntervalsActivityIntervalField,
  IntervalsActivityIntervals,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import type { LocalDateString } from './localDate';
import type { LocalDateTimeString } from './localDateTime';
import {
  type ZoneConfig,
  isZone,
  ownZoneConfig,
  resolveZoneConfig,
  zoneForFtpPercent,
} from './powerZones';
import type { RecordedInterval, RecordedProfile } from './profileCard';
import { resolveFtp } from './rideSettings';
import {
  type RouteSummary,
  summariseGarminRoute,
  summariseRoute,
} from './route';
import { skylineChartMetric } from './skylineChart';
import { zoneTimesFromIcu } from './timeInZone';
import { pick } from './typed';
import {
  type SharedActivity,
  type WithheldActivity,
  toWithheldActivity,
} from './withheldActivity';

export interface ActivityOnDay {
  id: string;
  day: LocalDateString;
}

const STORED_ACTIVITY_FIELDS = [
  'id',
  'name',
  'type',
  'start_date_local',
  'source',
  'device_name',
  'description',
  ...ACTIVITY_METRIC_FIELD_NAMES,
  'stream_types',
  'trainer',
  'paired_event_id',
  'icu_ftp',
  'icu_power_zones',
  'icu_zone_times',
] as const;

const STORED_ACTIVITY_FIELDS_UNDER_CONSENT = ['skyline_chart_bytes'] as const;

type StoredActivityField =
  | (typeof STORED_ACTIVITY_FIELDS)[number]
  | (typeof STORED_ACTIVITY_FIELDS_UNDER_CONSENT)[number]
  | ActivityHeartRateField;

export function activityDetailsFields(
  withHeartRate: boolean,
): readonly StoredActivityField[] {
  return withHeartRateFields(
    withHeartRate
      ? [...STORED_ACTIVITY_FIELDS, ...STORED_ACTIVITY_FIELDS_UNDER_CONSENT]
      : STORED_ACTIVITY_FIELDS,
    withHeartRate,
  );
}

export function activityDetailsListFields(
  withHeartRate: boolean,
): readonly (StoredActivityField | (typeof GARMIN_MATCH_FIELDS)[number])[] {
  return [
    ...new Set([
      ...activityDetailsFields(withHeartRate),
      ...GARMIN_MATCH_FIELDS,
    ]),
  ];
}

const STORED_INTERVAL_FIELDS = [
  'start_time',
  'end_time',
  'average_watts',
] as const;

const STORED_INTERVAL_FIELDS_UNDER_CONSENT = ['intensity', 'zone'] as const;

type StoredIntervalField =
  | (typeof STORED_INTERVAL_FIELDS)[number]
  | (typeof STORED_INTERVAL_FIELDS_UNDER_CONSENT)[number];

function storedIntervalFields(
  withHeartRate: boolean,
): readonly StoredIntervalField[] {
  return withHeartRate
    ? [...STORED_INTERVAL_FIELDS, ...STORED_INTERVAL_FIELDS_UNDER_CONSENT]
    : STORED_INTERVAL_FIELDS;
}

export function activityDetailsIntervalFields(
  withHeartRate: boolean,
): readonly IntervalsActivityIntervalField[] {
  return storedIntervalFields(withHeartRate).map(
    field => `icu_intervals.${field}` as const,
  );
}

export type StoredActivityInterval = Pick<
  IntervalsActivityInterval,
  StoredIntervalField
>;

export type StoredActivity = Pick<IntervalsActivity, StoredActivityField> & {
  type: string;
  icu_intervals?: StoredActivityInterval[];
};

export interface StoredGarminMatch {
  pairedEventId: number | null;
  listedNearby: GarminMatchableActivity[];
}

export type StoredWithheldActivity = WithheldActivity & {
  garminMatch?: StoredGarminMatch;
};

export type StoredActivityDetails =
  | { isWithheldActivity: false; activity: StoredActivity }
  | StoredWithheldActivity;

export type ActivityDetails =
  | {
      isWithheldActivity: false;
      title: string | null;
      type: string;
      startLocal: LocalDateTimeString;
      recorded: RecordedProfile;
      metrics: ActivityMetric[];
      description?: string;
      route: RouteSummary | null;
      pairedEventId: number | null;
      garminDevice: string | null;
    }
  | WithheldActivity;

export function toStoredActivity(
  listed: SharedActivity,
  { icu_intervals }: IntervalsActivityIntervals,
  withHeartRate: boolean,
): StoredActivity {
  return {
    ...pick(listed, activityDetailsFields(withHeartRate)),
    type: listed.type,
    ...(icu_intervals != null && {
      icu_intervals: icu_intervals.map(interval =>
        pick(interval, storedIntervalFields(withHeartRate)),
      ),
    }),
  };
}

export function toStoredWithheldActivity(
  listed: IntervalsActivity,
  listedNearby: readonly IntervalsActivity[],
): StoredWithheldActivity {
  const withheld = toWithheldActivity(listed);

  if (withheld.source !== 'garminConnect') return withheld;

  return {
    ...withheld,
    garminMatch: {
      pairedEventId: listed.paired_event_id ?? null,
      listedNearby: listedNearby.map(activity =>
        pick(activity, GARMIN_MATCH_FIELDS),
      ),
    },
  };
}

const NO_GARMIN_ACTIVITIES: readonly GarminActivity[] = [];

export function buildActivityDetails(
  stored: StoredActivityDetails,
  garminActivities: readonly GarminActivity[] = NO_GARMIN_ACTIVITIES,
): ActivityDetails {
  if (stored.isWithheldActivity) {
    return withheldOrFilledFromGarmin(stored, garminActivities);
  }

  const { activity } = stored;

  return {
    isWithheldActivity: false,
    title: activity.name?.trim() || null,
    type: activity.type,
    startLocal: activity.start_date_local,
    recorded: recordedProfileOf(activity),
    metrics: summariseActivity(activity),
    ...descriptionOf(activity),
    route: summariseRoute(activity),
    pairedEventId: activity.paired_event_id ?? null,
    garminDevice: garminDevice(activity),
  };
}

const NO_RECORDED_PROFILE: RecordedProfile = {
  intervals: [],
  endSeconds: 0,
  icuFtp: null,
  icuZoneConfig: null,
  icuZoneTimes: null,
};

function withheldOrFilledFromGarmin(
  { garminMatch, ...withheld }: StoredWithheldActivity,
  garminActivities: readonly GarminActivity[],
): ActivityDetails {
  const listed = garminMatch?.listedNearby.find(({ id }) => id === withheld.id);
  const garmin =
    garminMatch &&
    matchedGarminActivity(
      garminMatch.listedNearby,
      garminActivities,
      withheld.id,
    );

  if (!listed || !garmin) return withheld;

  return {
    isWithheldActivity: false,
    title: garmin.name.trim() || null,
    type: garmin.sport,
    startLocal: listed.start_date_local,
    recorded: NO_RECORDED_PROFILE,
    metrics: summariseActivity({
      type: garmin.sport,
      ...garminActivityMetrics(garmin),
    }),
    route: summariseGarminRoute(listed, garmin),
    pairedEventId: garminMatch.pairedEventId,
    garminDevice: isGarminDeviceName(garmin.deviceName)
      ? garmin.deviceName
      : null,
  };
}

export function awaitsGarminMatch(
  details: ActivityDetails | undefined,
  garminSettled: boolean,
): boolean {
  return (
    !garminSettled &&
    details?.isWithheldActivity === true &&
    details.source === 'garminConnect'
  );
}

export function routeOf(
  details: ActivityDetails | undefined,
): RouteSummary | null | undefined {
  if (details === undefined) return undefined;

  return details.isWithheldActivity ? null : details.route;
}

export function pairedEventIdOf(
  details: ActivityDetails | undefined,
): number | null {
  if (details === undefined || details.isWithheldActivity) return null;

  return details.pairedEventId;
}

function recordedProfileOf(activity: StoredActivity): RecordedProfile {
  const metric = skylineChartMetric(activity.skyline_chart_bytes);

  if (metric === 'heartRate' || metric === 'pace') return NO_RECORDED_PROFILE;

  const ftp = resolveFtp(activity.icu_ftp);
  const { powerOf, zoneConfig } =
    metric === 'power'
      ? {
          powerOf: powerRatedByIcu,
          zoneConfig: ownZoneConfig(activity.icu_power_zones),
        }
      : powerFromMeasuredWatts(ftp, activity.icu_power_zones);
  const timed = (activity.icu_intervals ?? [])
    .flatMap(interval => toTimedIntervalIfTimesUsable(interval, powerOf))
    .sort((a, b) => a.start - b.start);
  const spanStart = timed.length > 0 ? timed[0].start : 0;
  const spanEnd = Math.max(spanStart, ...timed.map(({ end }) => end));

  return {
    intervals: timed.flatMap(interval =>
      powerIntervalFromSpanStart(interval, spanStart),
    ),
    endSeconds: spanEnd - spanStart,
    icuFtp: ftp,
    icuZoneConfig: zoneConfig,
    icuZoneTimes: zoneTimesFromIcu(activity.icu_zone_times),
  };
}

type IntervalPower = Pick<RecordedInterval, 'intensity' | 'zone'>;

type PowerOfInterval = (
  interval: StoredActivityInterval,
) => IntervalPower | null;

function powerRatedByIcu({
  intensity,
  zone,
}: StoredActivityInterval): IntervalPower | null {
  return isFiniteNumber(intensity) && isZone(zone) ? { intensity, zone } : null;
}

function powerFromMeasuredWatts(
  ftp: number | null,
  powerZones: StoredActivity['icu_power_zones'],
): { powerOf: PowerOfInterval; zoneConfig: ZoneConfig } {
  const zoneConfig = resolveZoneConfig({ powerZones });

  return {
    zoneConfig,
    powerOf: ({ average_watts }) => {
      if (
        ftp === null ||
        !isFiniteNumber(average_watts) ||
        average_watts <= 0
      ) {
        return null;
      }

      const intensity = (average_watts * 100) / ftp;

      return { intensity, zone: zoneForFtpPercent(intensity, zoneConfig) };
    },
  };
}

function powerIntervalFromSpanStart(
  { start, end, power }: TimedInterval,
  spanStart: number,
): RecordedInterval[] {
  if (power === null) return [];

  return [
    {
      startSeconds: start - spanStart,
      endSeconds: end - spanStart,
      ...power,
    },
  ];
}

interface TimedInterval {
  start: number;
  end: number;
  power: IntervalPower | null;
}

function toTimedIntervalIfTimesUsable(
  interval: StoredActivityInterval,
  powerOf: PowerOfInterval,
): TimedInterval[] {
  const { start_time, end_time } = interval;

  if (
    !isFiniteNumber(start_time) ||
    !isFiniteNumber(end_time) ||
    end_time <= start_time
  ) {
    return [];
  }

  return [{ start: start_time, end: end_time, power: powerOf(interval) }];
}

function descriptionOf({ description }: StoredActivity): {
  description?: string;
} {
  const trimmed = description?.trim();

  return trimmed ? { description: trimmed } : {};
}
