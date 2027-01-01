import {
  ACTIVITY_HEART_RATE_FIELDS,
  ACTIVITY_METRIC_FIELD_NAMES,
  summariseActivity,
  withHeartRateFields,
} from '../activitySummary';

describe('summariseActivity', () => {
  it('lists the metrics the Activity has, in display order', () => {
    expect(
      summariseActivity({
        type: 'Ride',
        icu_variability_index: 1.04,
        icu_average_watts: 182,
        distance: 30_500,
        moving_time: 3600,
      }),
    ).toEqual([
      { metric: 'movingTime', value: 3600 },
      { metric: 'distance', value: 30_500 },
      { metric: 'averagePower', value: 182 },
      { metric: 'variabilityIndex', value: 1.04 },
    ]);
  });

  it('drops a metric the Activity lacks but keeps a 0 that is a result', () => {
    expect(
      summariseActivity({
        type: 'Ride',
        moving_time: 0,
        icu_training_load: 0,
        icu_average_watts: undefined,
      }),
    ).toEqual([
      { metric: 'movingTime', value: 0 },
      { metric: 'load', value: 0 },
    ]);
  });

  it('drops a zero distance, speed, elevation gain, average power and NP, which only mean nothing was recorded', () => {
    expect(
      summariseActivity({
        type: 'VirtualRide',
        moving_time: 3600,
        distance: 0,
        average_speed: 0,
        total_elevation_gain: 0,
        icu_average_watts: 0,
        icu_weighted_avg_watts: 0,
        average_heartrate: 138,
      }),
    ).toEqual([
      { metric: 'movingTime', value: 3600 },
      { metric: 'averageHeartRate', value: 138 },
    ]);
  });
});

describe('ACTIVITY_METRIC_FIELD_NAMES', () => {
  it('names the field of every summary metric but heart rate, in display order', () => {
    expect(ACTIVITY_METRIC_FIELD_NAMES).toEqual([
      'moving_time',
      'distance',
      'icu_training_load',
      'icu_intensity',
      'icu_average_watts',
      'icu_weighted_avg_watts',
      'average_cadence',
      'total_elevation_gain',
      'calories',
      'average_speed',
      'elapsed_time',
      'icu_variability_index',
    ]);
  });
});

describe('ACTIVITY_HEART_RATE_FIELDS', () => {
  it('names the average and max heart rate, which need the Health Data Consent', () => {
    expect(ACTIVITY_HEART_RATE_FIELDS).toEqual([
      'average_heartrate',
      'max_heartrate',
    ]);
  });
});

describe('withHeartRateFields', () => {
  it('adds the heart-rate fields with heart rate', () => {
    expect(withHeartRateFields(['moving_time', 'distance'], true)).toEqual([
      'moving_time',
      'distance',
      'average_heartrate',
      'max_heartrate',
    ]);
  });

  it('keeps the fields as they are without heart rate', () => {
    expect(withHeartRateFields(['moving_time', 'distance'], false)).toEqual([
      'moving_time',
      'distance',
    ]);
  });
});
