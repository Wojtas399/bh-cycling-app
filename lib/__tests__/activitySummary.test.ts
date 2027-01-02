import {
  ACTIVITY_HEART_RATE_FIELDS,
  ACTIVITY_METRIC_FIELD_NAMES,
  summariseActivity,
  withHeartRateFields,
} from '../activitySummary';

const EVERY_METRIC = {
  moving_time: 5520,
  distance: 48_200,
  icu_training_load: 92,
  icu_intensity: 81,
  icu_average_watts: 198,
  icu_weighted_avg_watts: 221,
  average_heartrate: 146,
  max_heartrate: 178,
  average_cadence: 88,
  total_elevation_gain: 640,
  calories: 1094,
  average_speed: 8.7,
  elapsed_time: 6180,
  icu_variability_index: 1.12,
};

describe('summariseActivity', () => {
  it.each([
    'Ride',
    'VirtualRide',
    'GravelRide',
    'MountainBikeRide',
    'EBikeRide',
    'EMountainBikeRide',
    'TrackRide',
    'Velomobile',
    'Handcycle',
  ])(
    'shows every metric of a %s, a Cycling Activity, with its riding time',
    type => {
      expect(summariseActivity({ type, ...EVERY_METRIC })).toEqual([
        { metric: 'ridingTime', value: 5520 },
        { metric: 'distance', value: 48_200 },
        { metric: 'load', value: 92 },
        { metric: 'intensity', value: 81 },
        { metric: 'averagePower', value: 198 },
        { metric: 'normalizedPower', value: 221 },
        { metric: 'averageHeartRate', value: 146 },
        { metric: 'maxHeartRate', value: 178 },
        { metric: 'cadence', value: 88 },
        { metric: 'elevationGain', value: 640 },
        { metric: 'calories', value: 1094 },
        { metric: 'averageSpeed', value: 8.7 },
        { metric: 'elapsedTime', value: 6180 },
        { metric: 'variabilityIndex', value: 1.12 },
      ]);
    },
  );

  it.each(['Run', 'TrailRun', 'VirtualRun', 'Walk', 'Hike'])(
    'shows a %s, a Foot Activity, with its moving time and pace in place of speed, and no NP, VI or cadence',
    type => {
      expect(summariseActivity({ type, ...EVERY_METRIC })).toEqual([
        { metric: 'movingTime', value: 5520 },
        { metric: 'distance', value: 48_200 },
        { metric: 'load', value: 92 },
        { metric: 'intensity', value: 81 },
        { metric: 'averagePower', value: 198 },
        { metric: 'averageHeartRate', value: 146 },
        { metric: 'maxHeartRate', value: 178 },
        { metric: 'elevationGain', value: 640 },
        { metric: 'calories', value: 1094 },
        { metric: 'averagePace', value: 8.7 },
        { metric: 'elapsedTime', value: 6180 },
      ]);
    },
  );

  it('drops a zero pace on a Foot Activity, as a treadmill run without a foot pod has', () => {
    expect(
      summariseActivity({
        type: 'VirtualRun',
        moving_time: 1800,
        distance: 0,
        average_speed: 0,
        total_elevation_gain: 0,
        icu_average_watts: 0,
        elapsed_time: 1800,
      }),
    ).toEqual([
      { metric: 'movingTime', value: 1800 },
      { metric: 'elapsedTime', value: 1800 },
    ]);
  });

  it.each([
    'WeightTraining',
    'HighIntensityIntervalTraining',
    'Swim',
    'Yoga',
    'Rowing',
    'Workout',
  ])(
    'shows a %s, neither a Cycling nor a Foot Activity, with its time, distance, load, intensity, heart rate and calories',
    type => {
      expect(summariseActivity({ type, ...EVERY_METRIC })).toEqual([
        { metric: 'time', value: 5520 },
        { metric: 'distance', value: 48_200 },
        { metric: 'load', value: 92 },
        { metric: 'intensity', value: 81 },
        { metric: 'averageHeartRate', value: 146 },
        { metric: 'maxHeartRate', value: 178 },
        { metric: 'calories', value: 1094 },
        { metric: 'elapsedTime', value: 6180 },
      ]);
    },
  );

  it.each([
    ['the same', 3480],
    ['under a minute longer, which rounds to the same', 3500],
  ])(
    'leaves out the total time of a sport with no kind when it shows as its time: %s',
    (_, elapsedTime) => {
      expect(
        summariseActivity({
          type: 'WeightTraining',
          moving_time: 3480,
          elapsed_time: elapsedTime,
        }),
      ).toEqual([{ metric: 'time', value: 3480 }]);
    },
  );

  it('shows the total time of a sport with no kind when its time is missing', () => {
    expect(summariseActivity({ type: 'Yoga', elapsed_time: 3600 })).toEqual([
      { metric: 'elapsedTime', value: 3600 },
    ]);
  });

  it.each(['Ride', 'Run'])(
    'keeps the total time of a %s even when it is the same as its moving time',
    type => {
      expect(
        summariseActivity({ type, moving_time: 3600, elapsed_time: 3600 }),
      ).toEqual([
        expect.objectContaining({ value: 3600 }),
        { metric: 'elapsedTime', value: 3600 },
      ]);
    },
  );

  it('drops a metric the Activity lacks but keeps a 0 that is a result', () => {
    expect(
      summariseActivity({
        type: 'Ride',
        moving_time: 0,
        icu_training_load: 0,
        icu_average_watts: undefined,
      }),
    ).toEqual([
      { metric: 'ridingTime', value: 0 },
      { metric: 'load', value: 0 },
    ]);
  });

  it.each([
    ['zero', 0, 0, 0],
    ['so small that it reads as zero', 30, 0.01, 0.4],
  ])(
    'drops a distance, speed, elevation gain, power, NP or cadence that is %s, which only means nothing was recorded',
    (_, distance, averageSpeed, other) => {
      expect(
        summariseActivity({
          type: 'VirtualRide',
          moving_time: 3600,
          distance,
          average_speed: averageSpeed,
          total_elevation_gain: other,
          icu_average_watts: other,
          icu_weighted_avg_watts: other,
          average_cadence: other,
          average_heartrate: 138,
        }),
      ).toEqual([
        { metric: 'ridingTime', value: 3600 },
        { metric: 'averageHeartRate', value: 138 },
      ]);
    },
  );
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
