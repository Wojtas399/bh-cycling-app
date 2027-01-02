import {
  type ActivityDetails,
  activityDetailsFields,
  buildActivityDetails,
  pairedEventIdOf,
  routeOf,
  toStoredActivity,
} from '../activityDetails';
import type { RouteSummary } from '../route';
import type { WithheldActivity } from '../withheldActivity';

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
      'icu_zone_times',
    ]);
    expect(activityDetailsFields(true)).toEqual([
      ...activityDetailsFields(false),
      ...FIELDS_UNDER_CONSENT,
    ]);
  });
});

describe('toStoredActivity', () => {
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
