import {
  type ActivityDetails,
  activityDetailsFields,
  buildActivityDetails,
  pairedEventIdOf,
  routeOf,
  toStoredActivity,
  toStoredWithheldActivity,
} from '../activityDetails';
import type {
  IntervalsActivity,
  IntervalsActivityInterval,
  IntervalsActivityIntervals,
} from '../intervalsApi';
import { resolveZoneConfig } from '../powerZones';
import type { RouteSummary } from '../route';
import type { SharedActivity, WithheldActivity } from '../withheldActivity';
import { withheldGarminConnectActivity } from '@/test-utils/garminActivities';
import { readIntervalsBody } from '@/test-utils/intervalsJson';
import { SKYLINE_CHART } from '@/test-utils/skylineChart';

const WITHHELD: WithheldActivity = {
  isWithheldActivity: true,
  id: '17895541',
  source: 'strava',
  startTime: '16:42',
};

const ROUTE: RouteSummary = {
  activityId: 'i196064284',
  distanceMeters: 48_200,
  startLocal: '2026-10-23T16:42:00',
  finishLocal: '2026-10-23T18:25:00',
};

function shown({
  route = null,
  pairedEventId = null,
}: {
  route?: RouteSummary | null;
  pairedEventId?: number | null;
} = {}): Extract<ActivityDetails, { isWithheldActivity: false }> {
  return {
    isWithheldActivity: false,
    title: null,
    type: 'Ride',
    startLocal: '2026-10-23T16:42:00',
    recorded: {
      intervals: [],
      endSeconds: 0,
      icuFtp: null,
      icuZoneConfig: null,
      icuZoneTimes: null,
    },
    metrics: [],
    route,
    pairedEventId,
    garminDevice: null,
  };
}

describe('routeOf', () => {
  it("is the Activity's Route summary", () => {
    expect(routeOf(shown({ route: ROUTE }))).toBe(ROUTE);
  });

  it('is null for an Activity without a Route', () => {
    expect(routeOf(shown({ route: null }))).toBeNull();
  });

  it('is null for a Withheld Activity', () => {
    expect(routeOf(WITHHELD)).toBeNull();
  });

  it('is undefined while the details are still loading', () => {
    expect(routeOf(undefined)).toBeUndefined();
  });
});

describe('pairedEventIdOf', () => {
  it('is the event the Activity is paired to', () => {
    expect(pairedEventIdOf(shown({ pairedEventId: 4242 }))).toBe(4242);
  });

  it('is null for an Activity that is not paired', () => {
    expect(pairedEventIdOf(shown({ pairedEventId: null }))).toBeNull();
  });

  it('is null for a Withheld Activity', () => {
    expect(pairedEventIdOf(WITHHELD)).toBeNull();
  });

  it('is null while the details are still loading', () => {
    expect(pairedEventIdOf(undefined)).toBeNull();
  });
});

describe('activityDetailsFields', () => {
  const HEART_RATE_FIELDS = ['average_heartrate', 'max_heartrate'];
  const FIELDS_UNDER_CONSENT = ['skyline_chart_bytes', ...HEART_RATE_FIELDS];

  it('asks for the heart rate and the chart field, which can hold intensities from heart rate, only with the consent', () => {
    expect(activityDetailsFields(true)).toEqual(
      expect.arrayContaining(FIELDS_UNDER_CONSENT),
    );
    expect(activityDetailsFields(false)).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/heartrate|skyline_chart_bytes/),
      ]),
    );
  });

  it('asks for every other field Activity Details stores either way', () => {
    expect(activityDetailsFields(false)).toEqual([
      'id',
      'name',
      'type',
      'start_date_local',
      'source',
      'device_name',
      'description',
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
      'stream_types',
      'trainer',
      'paired_event_id',
      'icu_ftp',
      'icu_power_zones',
      'icu_zone_times',
    ]);
    expect(activityDetailsFields(true)).toEqual([
      ...activityDetailsFields(false),
      ...FIELDS_UNDER_CONSENT,
    ]);
  });
});

describe('toStoredActivity', () => {
  it('keeps only the agreed fields of the body, and of each interval, from a slice of the full body with fields Activity Details never reads', () => {
    const listed = readIntervalsBody<SharedActivity>(
      {
        id: 'i196064284',
        name: 'Popołudniowa jazda',
        type: 'Ride',
        start_date_local: '2026-10-23T16:42:00',
        source: 'UPLOAD',
        device_name: 'Garmin Edge 540',
        description: 'Wiatr w twarz.',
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
        stream_types: ['time', 'watts', 'latlng'],
        trainer: false,
        paired_event_id: 4242,
        icu_ftp: 268,
        icu_power_zones: [55, 75, 90, 105, 120, 150, 999],
        icu_joules: 1_090_000,
        compliance: null,
        external_id: '25085818414',
        icu_zone_times: [{ id: 'Z1', secs: 900 }],
        skyline_chart_bytes: SKYLINE_CHART.power,
      },
      {
        icu_athlete_id: 'athlete-1',
        interval_summary: ['1x 1h28m 279w'],
        icu_power_hr_z2: 1.4,
      },
    );
    const intervals = readIntervalsBody<IntervalsActivityIntervals>(
      {
        icu_intervals: [
          readIntervalsBody<IntervalsActivityInterval>(
            {
              start_time: 0,
              end_time: 900,
              intensity: 62,
              zone: 2,
              average_watts: 166,
              type: 'RECOVERY',
            },
            { label: null, moving_time: 880 },
          ),
          readIntervalsBody<IntervalsActivityInterval>(
            {
              start_time: 900,
              end_time: 6180,
              intensity: 104,
              zone: 4,
              average_watts: 279,
              type: 'WORK',
            },
            { label: null, moving_time: 4640 },
          ),
        ],
      },
      { id: 'i196064284', icu_groups: [] },
    );

    expect(toStoredActivity(listed, intervals, true)).toStrictEqual({
      id: 'i196064284',
      name: 'Popołudniowa jazda',
      type: 'Ride',
      start_date_local: '2026-10-23T16:42:00',
      source: 'UPLOAD',
      device_name: 'Garmin Edge 540',
      description: 'Wiatr w twarz.',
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
      stream_types: ['time', 'watts', 'latlng'],
      trainer: false,
      paired_event_id: 4242,
      icu_ftp: 268,
      icu_power_zones: [55, 75, 90, 105, 120, 150, 999],
      icu_zone_times: [{ id: 'Z1', secs: 900 }],
      skyline_chart_bytes: SKYLINE_CHART.power,
      icu_intervals: [
        {
          start_time: 0,
          end_time: 900,
          intensity: 62,
          zone: 2,
          average_watts: 166,
        },
        {
          start_time: 900,
          end_time: 6180,
          intensity: 104,
          zone: 4,
          average_watts: 279,
        },
      ],
    });
  });

  const LISTED_WITH_HEART_RATE = {
    id: 'i42',
    name: 'Popołudniowa jazda',
    type: 'Ride',
    start_date_local: '2026-10-23T16:42:00',
    moving_time: 600,
    distance: 5000,
    average_heartrate: 146,
    max_heartrate: 178,
  };

  it('keeps the heart rate with it', () => {
    expect(toStoredActivity(LISTED_WITH_HEART_RATE, {}, true)).toMatchObject({
      average_heartrate: 146,
      max_heartrate: 178,
    });
  });

  it('keeps no heart rate without it, even when Intervals.icu sends one', () => {
    const stored = toStoredActivity(LISTED_WITH_HEART_RATE, {}, false);

    expect(stored).not.toHaveProperty('average_heartrate');
    expect(stored).not.toHaveProperty('max_heartrate');
    expect(stored).toMatchObject({ moving_time: 600, distance: 5000 });
  });
});

describe('toStoredWithheldActivity', () => {
  it('keeps only what matching needs from a Withheld Activity from Garmin Connect and the activities around its day', () => {
    const withheld = withheldGarminConnectActivity('2026-10-23T08:30:00', {
      id: 'i196064284',
      external_id: '25085818414',
      paired_event_id: 4242,
    });
    const listedNearby = [
      withheld,
      readIntervalsBody<IntervalsActivity>({
        id: 'i1',
        name: 'Popołudniowa jazda',
        type: 'Ride',
        start_date_local: '2026-10-23T16:42:00',
        device_name: 'Garmin Edge 540',
        moving_time: 5520,
        distance: 48_200,
        calories: 900,
      }),
    ];

    expect(toStoredWithheldActivity(withheld, listedNearby)).toStrictEqual({
      isWithheldActivity: true,
      id: 'i196064284',
      source: 'garminConnect',
      startTime: '8:30',
      garminMatch: {
        pairedEventId: 4242,
        listedNearby: [
          {
            id: 'i196064284',
            start_date_local: '2026-10-23T08:30:00',
            source: 'GARMIN_CONNECT',
            external_id: '25085818414',
          },
          {
            id: 'i1',
            name: 'Popołudniowa jazda',
            type: 'Ride',
            start_date_local: '2026-10-23T16:42:00',
            device_name: 'Garmin Edge 540',
          },
        ],
      },
    });
  });
});

describe('buildActivityDetails', () => {
  it('leaves out of the Activity Profile an interval with missing times or one that ends before it starts', () => {
    const details = buildActivityDetails({
      isWithheldActivity: false,
      activity: {
        id: 'i42',
        type: 'Ride',
        start_date_local: '2026-10-23T16:42:00',
        moving_time: 600,
        distance: 0,
        skyline_chart_bytes: SKYLINE_CHART.power,
        icu_intervals: [
          { start_time: 0, end_time: 600, intensity: 80, zone: 3 },
          { end_time: 1200, intensity: 90, zone: 4 },
          { start_time: 900, end_time: 900, intensity: 90, zone: 4 },
          { start_time: 2000, end_time: 1500, intensity: 90, zone: 4 },
        ],
      },
    });

    expect(details).toMatchObject({
      recorded: {
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 80, zone: 3 },
        ],
        endSeconds: 600,
      },
    });
  });

  it('draws an interval with no intensity or no zone as a gap in the Activity Profile', () => {
    const details = buildActivityDetails({
      isWithheldActivity: false,
      activity: {
        id: 'i42',
        type: 'Ride',
        start_date_local: '2026-10-23T16:42:00',
        moving_time: 1800,
        distance: 0,
        skyline_chart_bytes: SKYLINE_CHART.power,
        icu_intervals: [
          { start_time: 0, end_time: 600, intensity: 80, zone: 3 },
          { start_time: 600, end_time: 1200, intensity: null, zone: 4 },
          { start_time: 1200, end_time: 1800, intensity: 90, zone: null },
        ],
      },
    });

    expect(details).toMatchObject({
      recorded: {
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 80, zone: 3 },
        ],
        endSeconds: 1800,
      },
    });
  });

  describe('Activity Profile by the metric in the chart field', () => {
    const FROM_INTERVALS_ICU = [
      { startSeconds: 0, endSeconds: 600, intensity: 55, zone: 1 },
      { startSeconds: 600, endSeconds: 1800, intensity: 96, zone: 4 },
    ];
    const FROM_MEASURED_WATTS_AT_250_W = [
      { startSeconds: 0, endSeconds: 600, intensity: 60, zone: 2 },
      { startSeconds: 600, endSeconds: 1800, intensity: 100, zone: 4 },
    ];

    function intervalsOf(
      skyline_chart_bytes: string | string[] | null | undefined,
    ) {
      const details = buildActivityDetails({
        isWithheldActivity: false,
        activity: {
          id: 'i42',
          type: 'Run',
          start_date_local: '2026-10-23T16:42:00',
          moving_time: 1800,
          distance: 5000,
          icu_ftp: 250,
          icu_power_zones: [55, 75, 90, 105, 120, 150, 999],
          skyline_chart_bytes,
          icu_intervals: [
            {
              start_time: 0,
              end_time: 600,
              intensity: 55,
              zone: 1,
              average_watts: 150,
            },
            {
              start_time: 600,
              end_time: 1800,
              intensity: 96,
              zone: 4,
              average_watts: 250,
            },
          ],
        },
      });

      if (details.isWithheldActivity) throw new Error('Expected an Activity.');

      return details.recorded.intervals;
    }

    it.each([
      ['power', SKYLINE_CHART.power, FROM_INTERVALS_ICU],
      ['power, in a list of one', [SKYLINE_CHART.power], FROM_INTERVALS_ICU],
      ['heart rate', SKYLINE_CHART.heartRate, []],
      ['heart rate, in a list of one', [SKYLINE_CHART.heartRate], []],
      ['pace', SKYLINE_CHART.pace, []],
    ])('follows a chart field measured by %s', (_, chart, expected) => {
      expect(intervalsOf(chart)).toEqual(expected);
    });

    it.each([
      ['no chart field', undefined],
      ['a null chart field', null],
      ['an empty chart field', ''],
      ['an empty list', []],
      ['a chart without a metric', SKYLINE_CHART.withoutMetric],
      ['a chart of an unknown metric', SKYLINE_CHART.ofUnknownMetric],
      ['a chart cut short', SKYLINE_CHART.cutShort],
      ['a chart that is not base64', SKYLINE_CHART.notBase64],
    ])(
      "draws power from the intervals' measured watts, at the Activity's FTP and zones, with %s",
      (_, chart) => {
        expect(intervalsOf(chart)).toEqual(FROM_MEASURED_WATTS_AT_250_W);
      },
    );

    it('has no profile from measured watts without an FTP to measure them against', () => {
      const details = buildActivityDetails({
        isWithheldActivity: false,
        activity: {
          id: 'i42',
          type: 'Ride',
          start_date_local: '2026-10-23T16:42:00',
          moving_time: 600,
          distance: 5000,
          icu_ftp: null,
          icu_intervals: [{ start_time: 0, end_time: 600, average_watts: 200 }],
        },
      });

      expect(details).toMatchObject({ recorded: { intervals: [] } });
    });

    it("counts measured watts in Coggan's zones, and draws the card's zone lines from them, when the Activity kept no power zones", () => {
      const details = buildActivityDetails({
        isWithheldActivity: false,
        activity: {
          id: 'i42',
          type: 'Ride',
          start_date_local: '2026-10-23T16:42:00',
          moving_time: 600,
          distance: 5000,
          icu_ftp: 200,
          icu_intervals: [{ start_time: 0, end_time: 600, average_watts: 116 }],
        },
      });

      expect(details).toMatchObject({
        recorded: {
          intervals: [
            { startSeconds: 0, endSeconds: 600, intensity: 58, zone: 2 },
          ],
          icuZoneConfig: resolveZoneConfig(),
        },
      });
    });
  });

  describe('garminDevice', () => {
    function builtWithDevice(device_name: string | undefined) {
      return buildActivityDetails({
        isWithheldActivity: false,
        activity: {
          id: 'i42',
          name: 'Popołudniowa jazda',
          type: 'Ride',
          start_date_local: '2026-10-23T16:42:00',
          moving_time: 600,
          distance: 5000,
          ...(device_name !== undefined && { device_name }),
        },
      });
    }

    it('names the Garmin device the Activity was recorded on', () => {
      expect(builtWithDevice('Garmin Edge 540')).toMatchObject({
        garminDevice: 'Garmin Edge 540',
      });
    });

    it.each([['Wahoo ELEMNT BOLT'], [undefined]])(
      'is null for the device %p',
      device => {
        expect(builtWithDevice(device)).toMatchObject({ garminDevice: null });
      },
    );
  });
});
