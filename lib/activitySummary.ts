import type { IntervalsActivity } from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';

export type ActivityMetricKey =
  | 'ridingTime'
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
  | 'elapsedTime'
  | 'variabilityIndex';

export interface ActivityMetric {
  metric: ActivityMetricKey;
  value: number;
}

const ACTIVITY_METRIC_FIELDS = [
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
] as const satisfies readonly (readonly [
  ActivityMetricKey,
  keyof IntervalsActivity,
])[];

export type ActivityMetricField = (typeof ACTIVITY_METRIC_FIELDS)[number][1];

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
  ACTIVITY_METRIC_FIELDS.map(([, field]) => field).filter(
    field => !HEART_RATE_FIELDS.has(field),
  );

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
  return ACTIVITY_METRIC_FIELDS.flatMap(([metric, field]) => {
    const value = activity[field];

    return isFiniteNumber(value) && isRecorded(field, value)
      ? [{ metric, value }]
      : [];
  });
}

function isRecorded(field: ActivityMetricField, value: number): boolean {
  return value > 0 || !FIELDS_WHOSE_ZERO_MEANS_NOT_RECORDED.has(field);
}
