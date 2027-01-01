import { isRideType } from './cyclingWorkout';
import { formatMetric } from './formatWorkoutMetric';
import type { IntervalsActivity } from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';

export type ActivityMetricKey =
  | 'ridingTime'
  | 'movingTime'
  | 'time'
  | 'distance'
  | 'load'
  | 'intensity'
  | 'averagePower'
  | 'normalizedPower'
  | 'averageHeartRate'
  | 'maxHeartRate'
  | 'cadence'
  | 'elevationGain'
  | 'calories'
  | 'averageSpeed'
  | 'averagePace'
  | 'elapsedTime'
  | 'variabilityIndex';

export interface ActivityMetric {
  metric: ActivityMetricKey;
  value: number;
}

const ACTIVITY_METRIC_FIELDS = [
  'moving_time',
  'distance',
  'icu_training_load',
  'icu_intensity',
  'icu_average_watts',
  'icu_weighted_avg_watts',
  'average_heartrate',
  'max_heartrate',
  'average_cadence',
  'total_elevation_gain',
  'calories',
  'average_speed',
  'elapsed_time',
  'icu_variability_index',
] as const satisfies readonly (keyof IntervalsActivity)[];

export type ActivityMetricField = (typeof ACTIVITY_METRIC_FIELDS)[number];

type ActivityKind = 'cycling' | 'foot' | 'other';

const FOOT_TYPES: ReadonlySet<string> = new Set([
  'Run',
  'TrailRun',
  'VirtualRun',
  'Walk',
  'Hike',
]);

function activityKind(type: string): ActivityKind {
  if (isRideType(type)) return 'cycling';

  return FOOT_TYPES.has(type) ? 'foot' : 'other';
}

const METRICS_BY_KIND: Record<
  ActivityKind,
  readonly (readonly [ActivityMetricKey, ActivityMetricField])[]
> = {
  cycling: [
    ['ridingTime', 'moving_time'],
    ['distance', 'distance'],
    ['load', 'icu_training_load'],
    ['intensity', 'icu_intensity'],
    ['averagePower', 'icu_average_watts'],
    ['normalizedPower', 'icu_weighted_avg_watts'],
    ['averageHeartRate', 'average_heartrate'],
    ['maxHeartRate', 'max_heartrate'],
    ['cadence', 'average_cadence'],
    ['elevationGain', 'total_elevation_gain'],
    ['calories', 'calories'],
    ['averageSpeed', 'average_speed'],
    ['elapsedTime', 'elapsed_time'],
    ['variabilityIndex', 'icu_variability_index'],
  ],
  foot: [
    ['movingTime', 'moving_time'],
    ['distance', 'distance'],
    ['load', 'icu_training_load'],
    ['intensity', 'icu_intensity'],
    ['averagePower', 'icu_average_watts'],
    ['averageHeartRate', 'average_heartrate'],
    ['maxHeartRate', 'max_heartrate'],
    ['elevationGain', 'total_elevation_gain'],
    ['calories', 'calories'],
    ['averagePace', 'average_speed'],
    ['elapsedTime', 'elapsed_time'],
  ],
  other: [
    ['time', 'moving_time'],
    ['distance', 'distance'],
    ['load', 'icu_training_load'],
    ['intensity', 'icu_intensity'],
    ['averageHeartRate', 'average_heartrate'],
    ['maxHeartRate', 'max_heartrate'],
    ['calories', 'calories'],
    ['elapsedTime', 'elapsed_time'],
  ],
};

export const ACTIVITY_HEART_RATE_FIELDS = [
  'average_heartrate',
  'max_heartrate',
] as const satisfies readonly ActivityMetricField[];

export type ActivityHeartRateField =
  (typeof ACTIVITY_HEART_RATE_FIELDS)[number];

const HEART_RATE_FIELDS: ReadonlySet<ActivityMetricField> = new Set(
  ACTIVITY_HEART_RATE_FIELDS,
);

export const ACTIVITY_METRIC_FIELD_NAMES: readonly ActivityMetricField[] =
  ACTIVITY_METRIC_FIELDS.filter(field => !HEART_RATE_FIELDS.has(field));

export function withHeartRateFields<Field extends keyof IntervalsActivity>(
  fields: readonly Field[],
  withHeartRate: boolean,
): readonly (Field | ActivityHeartRateField)[] {
  return withHeartRate ? [...fields, ...ACTIVITY_HEART_RATE_FIELDS] : fields;
}

const FIELDS_WHOSE_ZERO_MEANS_NOT_RECORDED: ReadonlySet<ActivityMetricField> =
  new Set([
    'distance',
    'average_speed',
    'total_elevation_gain',
    'icu_average_watts',
    'icu_weighted_avg_watts',
  ]);

export type SummarisedActivity = Partial<
  Pick<IntervalsActivity, ActivityMetricField>
> & { type: string };

export function summariseActivity(
  activity: SummarisedActivity,
): ActivityMetric[] {
  const kind = activityKind(activity.type);
  const metrics = METRICS_BY_KIND[kind].flatMap(([metric, field]) => {
    const value = activity[field];

    return isFiniteNumber(value) && isRecorded(field, value)
      ? [{ metric, value }]
      : [];
  });

  return kind === 'other' ? withoutTotalTimeShownAsTime(metrics) : metrics;
}

function withoutTotalTimeShownAsTime(
  metrics: ActivityMetric[],
): ActivityMetric[] {
  const time = metrics.find(({ metric }) => metric === 'time');

  if (time === undefined) return metrics;

  const shownTime = formatMetric('time', time.value);

  return metrics.filter(
    ({ metric, value }) =>
      metric !== 'elapsedTime' || formatMetric(metric, value) !== shownTime,
  );
}

function isRecorded(field: ActivityMetricField, value: number): boolean {
  return value > 0 || !FIELDS_WHOSE_ZERO_MEANS_NOT_RECORDED.has(field);
}
