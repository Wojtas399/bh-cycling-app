import {
  ACTIVITY_METRIC_FIELD_NAMES,
  type ActivityHeartRateField,
  type ActivityMetric,
  summariseActivity,
  withHeartRateFields,
} from './activitySummary';
import { garminDevice } from './garminAttribution';
import type {
  IntervalsActivity,
  IntervalsActivityInterval,
  IntervalsActivityIntervalField,
  IntervalsActivityIntervals,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import type { LocalDateString } from './localDate';
import {
  type LocalDateTimeString,
  type LocalTimeString,
  formatLocalTime,
} from './localDateTime';
import { type Zone, isZone } from './powerZones';
import type { RecordedInterval, RecordedProfile } from './profileCard';
import { resolveFtp } from './rideSettings';
import { type RouteSummary, summariseRoute } from './route';
import { zoneTimesFromIcu } from './timeInZone';
import { pick } from './typed';
import {
  type SharedActivity,
  type SourceLabel,
  sourceLabel,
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
  'icu_zone_times',
] as const;

type StoredActivityField =
  | (typeof STORED_ACTIVITY_FIELDS)[number]
  | ActivityHeartRateField;

export function activityDetailsFields(
  withHeartRate: boolean,
): readonly StoredActivityField[] {
  return withHeartRateFields(STORED_ACTIVITY_FIELDS, withHeartRate);
}

const STORED_INTERVAL_FIELDS = [
  'start_time',
  'end_time',
  'intensity',
  'zone',
] as const;

export const ACTIVITY_DETAILS_INTERVAL_FIELDS: readonly IntervalsActivityIntervalField[] =
  STORED_INTERVAL_FIELDS.map(field => `icu_intervals.${field}` as const);

export type StoredActivityInterval = Pick<
  IntervalsActivityInterval,
  (typeof STORED_INTERVAL_FIELDS)[number]
>;

export type StoredActivity = Pick<IntervalsActivity, StoredActivityField> & {
  type: string;
  icu_intervals?: StoredActivityInterval[];
};

export interface WithheldActivityDetails {
  isWithheldActivity: true;
  source: SourceLabel;
  startTime: LocalTimeString;
}

export type StoredActivityDetails =
  | { isWithheldActivity: false; activity: StoredActivity }
  | WithheldActivityDetails;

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
  | WithheldActivityDetails;

export function toWithheldActivityDetails({
  source,
  start_date_local,
}: Pick<
  IntervalsActivity,
  'source' | 'start_date_local'
>): WithheldActivityDetails {
  return {
    isWithheldActivity: true,
    source: sourceLabel(source),
    startTime: formatLocalTime(start_date_local),
  };
}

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
        pick(interval, STORED_INTERVAL_FIELDS),
      ),
    }),
  };
}

export function buildActivityDetails(
  stored: StoredActivityDetails,
): ActivityDetails {
  if (stored.isWithheldActivity) return stored;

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

function recordedProfileOf({
  icu_intervals,
  icu_ftp,
  icu_zone_times,
}: StoredActivity): RecordedProfile {
  const timed = (icu_intervals ?? [])
    .flatMap(toTimedIntervalIfTimesUsable)
    .sort((a, b) => a.start - b.start);
  const spanStart = timed.length > 0 ? timed[0].start : 0;
  const spanEnd = Math.max(spanStart, ...timed.map(({ end }) => end));

  return {
    intervals: timed.flatMap(interval =>
      powerIntervalFromSpanStart(interval, spanStart),
    ),
    endSeconds: spanEnd - spanStart,
    icuFtp: resolveFtp(icu_ftp),
    icuZoneTimes: zoneTimesFromIcu(icu_zone_times),
  };
}

function powerIntervalFromSpanStart(
  { start, end, intensity, zone }: TimedInterval,
  spanStart: number,
): RecordedInterval[] {
  if (intensity === null || zone === null) return [];

  return [
    {
      startSeconds: start - spanStart,
      endSeconds: end - spanStart,
      intensity,
      zone,
    },
  ];
}

interface TimedInterval {
  start: number;
  end: number;
  intensity: number | null;
  zone: Zone | null;
}

function toTimedIntervalIfTimesUsable({
  start_time,
  end_time,
  intensity,
  zone,
}: StoredActivityInterval): TimedInterval[] {
  if (
    !isFiniteNumber(start_time) ||
    !isFiniteNumber(end_time) ||
    end_time <= start_time
  ) {
    return [];
  }

  const hasPower = isFiniteNumber(intensity) && isZone(zone);

  return [
    {
      start: start_time,
      end: end_time,
      intensity: hasPower ? intensity : null,
      zone: hasPower ? zone : null,
    },
  ];
}

function descriptionOf({ description }: StoredActivity): {
  description?: string;
} {
  const trimmed = description?.trim();

  return trimmed ? { description: trimmed } : {};
}
