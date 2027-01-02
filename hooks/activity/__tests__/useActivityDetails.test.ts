import {
  connectIntervals,
  disconnectIntervals,
  intervalsConnectionLoading,
} from '@/test-utils/intervalsConnection';

import {
  garminActivitiesNotSettled,
  garminActivityRanges,
  showGarminActivities,
} from '@/test-utils/mockGarminActivities';

import { useActivityDetails } from '../useActivityDetails';
import { awaitsGarminMatch } from '@/lib/activityDetails';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import {
  type IntervalsActivity,
  type IntervalsActivityInterval,
  type IntervalsActivityIntervals,
  IntervalsApiError,
  getActivities,
  getActivityIntervals,
} from '@/lib/intervalsApi';
import { intervalsKeys, removeIntervalsQueries } from '@/lib/intervalsQueries';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import {
  garminActivity,
  withheldGarminConnectActivity,
} from '@/test-utils/garminActivities';
import {
  type IntervalsJson,
  fromIntervalsJson,
  readIntervalsBody,
} from '@/test-utils/intervalsJson';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { SKYLINE_CHART } from '@/test-utils/skylineChart';
import { act, waitFor } from '@testing-library/react-native';

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getActivities: jest.fn(),
  getActivityIntervals: jest.fn(),
}));

const mockGetActivities = jest.mocked(getActivities);
const mockGetActivityIntervals = jest.mocked(getActivityIntervals);

const ACTIVITY_ID = 'i196064284';
const ACTIVITY_DAY = '2026-10-23';

function activity(
  overrides: Partial<IntervalsJson<IntervalsActivity>> = {},
): IntervalsActivity {
  return fromIntervalsJson<IntervalsActivity>({
    id: ACTIVITY_ID,
    name: 'Popołudniowa jazda',
    type: 'Ride',
    start_date_local: '2026-10-23T16:42:00',
    moving_time: 5520,
    distance: 48_200,
    skyline_chart_bytes: SKYLINE_CHART.power,
    ...overrides,
  });
}

function missingFieldsAsIntervalsIcuSendsThem(
  ...fields: (keyof IntervalsActivity)[]
): Partial<IntervalsJson<IntervalsActivity>> {
  return Object.fromEntries(fields.map(field => [field, null]));
}

function serve(
  listed: IntervalsActivity,
  intervals: IntervalsActivityIntervals = {},
): void {
  mockGetActivities.mockResolvedValue([listed]);
  mockGetActivityIntervals.mockResolvedValue(intervals);
}

function serveListedByDay(listed: readonly IntervalsActivity[]): void {
  mockGetActivities.mockImplementation(async (_token, _athlete, range) =>
    listed.filter(({ start_date_local }) => {
      const day = start_date_local.slice(0, 10);
      const oldest = range?.oldest ?? '';
      const newest = range?.newest ?? '';

      return day >= oldest && day <= newest;
    }),
  );
  mockGetActivityIntervals.mockResolvedValue({});
}

function renderDetails() {
  return renderHookWithClient(() =>
    useActivityDetails({ id: ACTIVITY_ID, day: ACTIVITY_DAY }),
  );
}

describe('useActivityDetails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    setHealthDataConsentWithdrawn(false);
  });

  describe('availability gate', () => {
    it('is loading and fetches nothing while the connection resolves', async () => {
      intervalsConnectionLoading();

      const { result } = await renderDetails();

      expect(result.current.availability).toBe('loading');
      expect(result.current.query.isPending).toBe(true);
      expect(mockGetActivities).not.toHaveBeenCalled();
      expect(mockGetActivityIntervals).not.toHaveBeenCalled();
    });

    it('is unavailable and fetches nothing when not connected', async () => {
      disconnectIntervals();

      const { result } = await renderDetails();

      expect(result.current.availability).toBe('unavailable');
      expect(mockGetActivities).not.toHaveBeenCalled();
      expect(mockGetActivityIntervals).not.toHaveBeenCalled();
    });

    it('is unavailable and fetches nothing while a reconnect is needed', async () => {
      connectIntervals();
      setNeedsReconnect(true);

      const { result } = await renderDetails();

      expect(result.current.availability).toBe('unavailable');
      expect(mockGetActivities).not.toHaveBeenCalled();
      expect(mockGetActivityIntervals).not.toHaveBeenCalled();
    });
  });

  async function loadedDetailsOf(
    body: IntervalsActivity,
    intervals?: IntervalsActivityIntervals,
  ) {
    connectIntervals();
    serve(body, intervals);

    const { result } = await renderDetails();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));

    return result.current.query.data;
  }

  async function shownDetailsOf(
    body: IntervalsActivity,
    intervals?: IntervalsActivityIntervals,
  ) {
    const details = await loadedDetailsOf(body, intervals);

    if (!details || details.isWithheldActivity) {
      throw new Error('Expected an Activity the screen can show.');
    }

    return details;
  }

  describe('hero', () => {
    it('carries the trimmed name as the title, with the sport type and start date-time', async () => {
      expect(
        await loadedDetailsOf(
          activity({
            name: '  Popołudniowa jazda \n',
            type: 'GravelRide',
            start_date_local: '2026-10-23T16:42:00',
          }),
        ),
      ).toMatchObject({
        isWithheldActivity: false,
        title: 'Popołudniowa jazda',
        type: 'GravelRide',
        startLocal: '2026-10-23T16:42:00',
      });
    });

    it.each([
      ['blank', ' \n '],
      ['empty', ''],
    ])(
      'has no title when the name is %s, so the screen can fall back to the sport',
      async (_, name) => {
        expect(
          await loadedDetailsOf(activity({ name, type: 'Run' })),
        ).toMatchObject({
          title: null,
          type: 'Run',
        });
      },
    );
  });

  describe('Activity Profile', () => {
    it.each([
      ['a HIIT session', 'HighIntensityIntervalTraining'],
      ['a ride without a power meter', 'Ride'],
    ])(
      'has none for %s Intervals.icu measured by heart rate',
      async (_, type) => {
        const details = await shownDetailsOf(
          activity({ type, skyline_chart_bytes: SKYLINE_CHART.heartRate }),
          {
            icu_intervals: [
              { start_time: 0, end_time: 1800, intensity: 54, zone: 1 },
              { start_time: 1800, end_time: 2400, intensity: 88, zone: 3 },
            ],
          },
        );

        expect(details.recorded.intervals).toEqual([]);
      },
    );

    it('keeps the profile of a ride Intervals.icu measured by power', async () => {
      const details = await shownDetailsOf(
        activity({ skyline_chart_bytes: SKYLINE_CHART.power }),
        {
          icu_intervals: [
            { start_time: 0, end_time: 600, intensity: 55, zone: 1 },
            { start_time: 600, end_time: 1800, intensity: 96.4, zone: 4 },
          ],
        },
      );

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 55, zone: 1 },
          { startSeconds: 600, endSeconds: 1800, intensity: 96.4, zone: 4 },
        ],
        endSeconds: 1800,
      });
    });

    it('keeps the profile of a run Intervals.icu measured by power, with its own FTP and power zones', async () => {
      const details = await shownDetailsOf(
        activity({
          type: 'Run',
          icu_ftp: 300,
          icu_power_zones: [50, 70, 85, 100, 115, 140, 999],
        }),
        {
          icu_intervals: [
            { start_time: 0, end_time: 600, intensity: 90, zone: 4 },
          ],
        },
      );

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 90, zone: 4 },
        ],
        icuFtp: 300,
        icuZoneConfig: [
          { zone: 1, minPct: 0, maxPct: 50 },
          { zone: 2, minPct: 50, maxPct: 70 },
          { zone: 3, minPct: 70, maxPct: 85 },
          { zone: 4, minPct: 85, maxPct: 100 },
          { zone: 5, minPct: 100, maxPct: 115 },
          { zone: 6, minPct: 115, maxPct: 140 },
          { zone: 7, minPct: 140, maxPct: 999 },
        ],
      });
    });

    describe('of an Activity without the chart field', () => {
      const OWN_FTP = 250;
      const OWN_POWER_ZONES = [60, 80, 95, 105, 120, 150, 999];

      it("is drawn from the intervals' measured watts, at the Activity's own FTP and power zones", async () => {
        const details = await shownDetailsOf(
          activity({
            skyline_chart_bytes: null,
            icu_ftp: OWN_FTP,
            icu_power_zones: OWN_POWER_ZONES,
          }),
          {
            icu_intervals: [
              {
                start_time: 0,
                end_time: 600,
                intensity: 70,
                zone: 2,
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
        );

        expect(details.recorded).toMatchObject({
          intervals: [
            { startSeconds: 0, endSeconds: 600, intensity: 60, zone: 1 },
            { startSeconds: 600, endSeconds: 1800, intensity: 100, zone: 4 },
          ],
          endSeconds: 1800,
        });
      });

      it('has none when its intervals have no measured watts', async () => {
        const details = await shownDetailsOf(
          activity({
            type: 'Walk',
            skyline_chart_bytes: null,
            icu_ftp: OWN_FTP,
            icu_power_zones: OWN_POWER_ZONES,
          }),
          {
            icu_intervals: [
              {
                start_time: 0,
                end_time: 1800,
                intensity: 54,
                zone: 1,
                average_watts: null,
              },
            ],
          },
        );

        expect(details.recorded.intervals).toEqual([]);
      });
    });

    it('carries each interval with power in seconds from the start of the first, with its intensity and zone', async () => {
      const details = await shownDetailsOf(activity(), {
        icu_intervals: [
          { start_time: 120, end_time: 720, intensity: 55, zone: 1 },
          { start_time: 720, end_time: 1920, intensity: 96.4, zone: 4 },
          { start_time: 1920, end_time: 2520, intensity: 121, zone: 6 },
        ],
      });

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 55, zone: 1 },
          { startSeconds: 600, endSeconds: 1800, intensity: 96.4, zone: 4 },
          { startSeconds: 1800, endSeconds: 2400, intensity: 121, zone: 6 },
        ],
        endSeconds: 2400,
      });
    });

    it.each([
      ['no intervals', undefined],
      ['an empty interval list', []],
      [
        'no power',
        [
          { start_time: 0, end_time: 1800, intensity: null, zone: null },
          { start_time: 1800, end_time: 3600, intensity: null, zone: null },
        ],
      ],
    ])('has no interval to draw with %s', async (_, icu_intervals) => {
      const details = await shownDetailsOf(activity(), { icu_intervals });

      expect(details.recorded.intervals).toEqual([]);
    });

    it('spans the interval without power after the only one with power', async () => {
      const details = await shownDetailsOf(activity(), {
        icu_intervals: [
          { start_time: 0, end_time: 1800, intensity: 88, zone: 3 },
          { start_time: 1800, end_time: 3600, intensity: null, zone: null },
        ],
      });

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 0, endSeconds: 1800, intensity: 88, zone: 3 },
        ],
        endSeconds: 3600,
      });
    });

    it('leaves an interval without power out, as a gap in the span', async () => {
      const details = await shownDetailsOf(activity(), {
        icu_intervals: [
          { start_time: 0, end_time: 600, intensity: 60, zone: 2 },
          { start_time: 600, end_time: 1200, intensity: null, zone: null },
          { start_time: 1200, end_time: 2400, intensity: 105, zone: 5 },
        ],
      });

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 0, endSeconds: 600, intensity: 60, zone: 2 },
          { startSeconds: 1200, endSeconds: 2400, intensity: 105, zone: 5 },
        ],
        endSeconds: 2400,
      });
    });

    it('starts the span at the first interval with usable times, even one without power', async () => {
      const details = await shownDetailsOf(activity(), {
        icu_intervals: [
          { start_time: 1200, end_time: 2400, intensity: 105, zone: 5 },
          { start_time: 300, end_time: 1200, intensity: null, zone: null },
        ],
      });

      expect(details.recorded).toMatchObject({
        intervals: [
          { startSeconds: 900, endSeconds: 2100, intensity: 105, zone: 5 },
        ],
        endSeconds: 2100,
      });
    });
  });

  describe('metrics', () => {
    it('lists every summary metric the Activity has, in display order', async () => {
      const details = await shownDetailsOf(
        activity({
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
        }),
      );

      expect(details.metrics).toEqual([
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
    });

    it('drops the metrics the Activity lacks, such as power on a ride without a meter', async () => {
      const details = await shownDetailsOf(
        activity({
          moving_time: 2400,
          distance: 7100,
          icu_average_watts: null,
          average_heartrate: 152,
          elapsed_time: 2460,
        }),
      );

      expect(details.metrics).toEqual([
        { metric: 'ridingTime', value: 2400 },
        { metric: 'distance', value: 7100 },
        { metric: 'averageHeartRate', value: 152 },
        { metric: 'elapsedTime', value: 2460 },
      ]);
    });

    it('shows only the time of a strength session, whose every other summary metric intervals.icu sends as null, and no total time that shows the same', async () => {
      const details = await shownDetailsOf(
        activity({
          name: 'Siłownia',
          type: 'WeightTraining',
          start_date_local: '2026-10-21T07:30:00',
          moving_time: 3480,
          elapsed_time: 3480,
          ...missingFieldsAsIntervalsIcuSendsThem(
            'distance',
            'icu_training_load',
            'icu_intensity',
            'icu_average_watts',
            'icu_weighted_avg_watts',
            'icu_variability_index',
            'average_heartrate',
            'max_heartrate',
            'average_cadence',
            'total_elevation_gain',
            'calories',
            'average_speed',
          ),
        }),
      );

      expect(details.metrics).toEqual([{ metric: 'time', value: 3480 }]);
    });

    it('shows a run with its moving time and pace, and no NP, VI or cadence', async () => {
      const details = await shownDetailsOf(
        activity({
          name: 'Bieg',
          type: 'Run',
          moving_time: 2700,
          distance: 9000,
          icu_training_load: 48,
          icu_average_watts: 246,
          icu_weighted_avg_watts: 251,
          icu_variability_index: 1.02,
          average_cadence: 86,
          average_speed: 3.33,
          elapsed_time: 2760,
        }),
      );

      expect(details.metrics).toEqual([
        { metric: 'movingTime', value: 2700 },
        { metric: 'distance', value: 9000 },
        { metric: 'load', value: 48 },
        { metric: 'averagePower', value: 246 },
        { metric: 'averagePace', value: 3.33 },
        { metric: 'elapsedTime', value: 2760 },
      ]);
    });

    it('leaves out the zero distance, speed and elevation gain of an indoor ride, which only mean nothing was recorded', async () => {
      const details = await shownDetailsOf(
        activity({
          type: 'VirtualRide',
          moving_time: 3600,
          distance: 0,
          average_speed: 0,
          total_elevation_gain: 0,
          icu_average_watts: 201,
          elapsed_time: 3600,
        }),
      );

      expect(details.metrics).toEqual([
        { metric: 'ridingTime', value: 3600 },
        { metric: 'averagePower', value: 201 },
        { metric: 'elapsedTime', value: 3600 },
      ]);
    });
  });

  describe('Opis', () => {
    it("is the Activity's description, trimmed", async () => {
      const details = await shownDetailsOf(
        activity({ description: '\n Przysiad 4×6, martwy ciąg 3×5.  ' }),
      );

      expect(details.description).toBe('Przysiad 4×6, martwy ciąg 3×5.');
    });

    it.each([
      ['blank', ' \n '],
      ['null', null],
      ['missing', undefined],
    ])('is absent when the description is %s', async (_, description) => {
      const details = await shownDetailsOf(activity({ description }));

      expect(details).not.toHaveProperty('description');
    });
  });

  describe('Route', () => {
    const OUTDOOR_STREAMS = ['time', 'watts', 'latlng'];

    it('summarises an outdoor GPS ride: its id, distance, start and finish', async () => {
      const details = await shownDetailsOf(
        activity({
          type: 'Ride',
          trainer: false,
          stream_types: OUTDOOR_STREAMS,
          distance: 48_200,
          start_date_local: '2026-10-23T16:42:00',
          elapsed_time: 6180,
        }),
      );

      expect(details.route).toEqual({
        activityId: ACTIVITY_ID,
        distanceMeters: 48_200,
        startLocal: '2026-10-23T16:42:00',
        finishLocal: '2026-10-23T18:25:00',
      });
    });

    it.each([
      [
        'a trainer ride',
        { type: 'Ride', trainer: true, stream_types: OUTDOOR_STREAMS },
      ],
      [
        'a VirtualRide',
        { type: 'VirtualRide', trainer: false, stream_types: OUTDOOR_STREAMS },
      ],
      [
        'a ride with no latlng stream',
        { type: 'Ride', trainer: false, stream_types: ['time', 'watts'] },
      ],
    ])('is null for %s', async (_, overrides) => {
      const details = await shownDetailsOf(activity(overrides));

      expect(details.route).toBeNull();
    });
  });

  describe('paired event', () => {
    it('is the event the Activity is paired to, for the Race header', async () => {
      const details = await shownDetailsOf(activity({ paired_event_id: 4242 }));

      expect(details.pairedEventId).toBe(4242);
    });

    it.each([
      ['missing', undefined],
      ['null', null],
    ])('is null when the paired event id is %s', async (_, paired_event_id) => {
      const details = await shownDetailsOf(activity({ paired_event_id }));

      expect(details.pairedEventId).toBeNull();
    });
  });

  describe('FTP', () => {
    it("is the FTP intervals.icu used for the ride, which the recorded strip's watts come from", async () => {
      const details = await shownDetailsOf(activity({ icu_ftp: 268 }));

      expect(details.recorded.icuFtp).toBe(268);
    });

    it.each([
      ['missing', undefined],
      ['null', null],
      ['zero', 0],
    ])('is null when it is %s', async (_, icu_ftp) => {
      const details = await shownDetailsOf(activity({ icu_ftp }));

      expect(details.recorded.icuFtp).toBeNull();
    });
  });

  describe('time in zone', () => {
    it("is intervals.icu's time in Z1–Z7, so the card agrees with it", async () => {
      const details = await shownDetailsOf(
        activity({
          icu_zone_times: [
            { id: 'Z1', secs: 610 },
            { id: 'Z2', secs: 3125 },
            { id: 'Z4', secs: 940 },
            { id: 'SS', secs: 1200 },
          ],
        }),
      );

      expect(details.recorded.icuZoneTimes).toEqual({
        1: 610,
        2: 3125,
        3: 0,
        4: 940,
        5: 0,
        6: 0,
        7: 0,
      });
    });

    it('is null without it, so the card counts the Activity Profile', async () => {
      const details = await shownDetailsOf(activity());

      expect(details.recorded.icuZoneTimes).toBeNull();
    });
  });

  describe('states', () => {
    it('makes a Withheld Activity unavailable rather than an empty Activity, naming its Source and start time', async () => {
      const stravaBodyAsVerified = readIntervalsBody<IntervalsActivity>(
        {
          id: ACTIVITY_ID,
          start_date_local: '2026-10-14T18:00:00',
          source: 'STRAVA',
          _note: 'STRAVA activities are not available via the API',
        },
        { icu_athlete_id: 'athlete-1' },
      );

      expect(await loadedDetailsOf(stravaBodyAsVerified)).toEqual({
        isWithheldActivity: true,
        id: ACTIVITY_ID,
        source: 'strava',
        startTime: '18:00',
      });
    });

    it('names Garmin Connect, never Strava, as the Source of a Garmin Connect stub', async () => {
      const garminStub = readIntervalsBody<IntervalsActivity>(
        {
          id: ACTIVITY_ID,
          start_date_local: '2026-10-14T07:30:00',
          source: 'GARMIN_CONNECT',
        },
        { icu_athlete_id: 'athlete-1' },
      );

      expect(await loadedDetailsOf(garminStub)).toEqual({
        isWithheldActivity: true,
        id: ACTIVITY_ID,
        source: 'garminConnect',
        startTime: '7:30',
      });
    });

    it.each([
      ['no name', { name: null }],
      ['no type', { type: null }],
    ])(
      'takes an Activity listed with %s for a Withheld Activity, as the Calendar does',
      async (_, overrides) => {
        expect(await loadedDetailsOf(activity(overrides))).toMatchObject({
          isWithheldActivity: true,
        });
      },
    );

    it('makes a Withheld Activity unavailable even when its intervals cannot be read', async () => {
      connectIntervals();
      mockGetActivities.mockResolvedValue([
        readIntervalsBody<IntervalsActivity>({
          id: ACTIVITY_ID,
          start_date_local: '2026-10-23T16:42:00',
        }),
      ]);
      mockGetActivityIntervals.mockRejectedValue(new IntervalsApiError(422));

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(result.current.query.data).toEqual({
        isWithheldActivity: true,
        id: ACTIVITY_ID,
        source: 'other',
        startTime: '16:42',
      });
    });

    it('surfaces an Activity missing from its day as an API error with status 404', async () => {
      connectIntervals();
      mockGetActivities.mockResolvedValue([activity({ id: 'i1' })]);
      mockGetActivityIntervals.mockRejectedValue(new IntervalsApiError(404));

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isError).toBe(true));
      expect(result.current.query.error).toBeInstanceOf(IntervalsApiError);
      expect(result.current.query.error).toMatchObject({ status: 404 });
      expect(result.current.query.data).toBeUndefined();
    });

    it("surfaces a failed read of the day's activities as its error", async () => {
      connectIntervals();
      mockGetActivities.mockRejectedValue(new IntervalsApiError(500));
      mockGetActivityIntervals.mockResolvedValue({});

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isError).toBe(true));
      expect(result.current.query.error).toMatchObject({ status: 500 });
    });

    it('surfaces a failed read of the intervals of a shared Activity as its error', async () => {
      connectIntervals();
      mockGetActivities.mockResolvedValue([activity()]);
      mockGetActivityIntervals.mockRejectedValue(new IntervalsApiError(500));

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isError).toBe(true));
      expect(result.current.query.error).toMatchObject({ status: 500 });
    });
  });

  describe('storage', () => {
    const activityKey = intervalsKeys.activity('athlete-1', ACTIVITY_ID, true);

    it('keeps only the agreed fields of the body, and of each interval, from a slice of the full body with fields Activity Details never reads', async () => {
      const body = readIntervalsBody<IntervalsActivity>(
        {
          id: ACTIVITY_ID,
          name: 'Popołudniowa jazda',
          type: 'Ride',
          start_date_local: '2026-10-23T16:42:00',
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
        { id: ACTIVITY_ID, icu_groups: [] },
      );

      connectIntervals();
      serve(body, intervals);

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(client.getQueryData(activityKey)).toStrictEqual({
        isWithheldActivity: false,
        activity: {
          id: ACTIVITY_ID,
          name: 'Popołudniowa jazda',
          type: 'Ride',
          start_date_local: '2026-10-23T16:42:00',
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
        },
      });
    });

    it('keeps no field the body leaves out', async () => {
      connectIntervals();
      serve(
        readIntervalsBody<IntervalsActivity>({
          id: ACTIVITY_ID,
          name: 'Siłownia',
          type: 'WeightTraining',
          start_date_local: '2026-10-21T07:30:00',
          moving_time: 3480,
        }),
        { icu_intervals: [] },
      );

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(client.getQueryData(activityKey)).toStrictEqual({
        isWithheldActivity: false,
        activity: {
          id: ACTIVITY_ID,
          name: 'Siłownia',
          type: 'WeightTraining',
          start_date_local: '2026-10-21T07:30:00',
          moving_time: 3480,
          icu_intervals: [],
        },
      });
    });

    it('stores a Withheld Activity as an explicit marker, with nothing of its body', async () => {
      connectIntervals();
      serve(
        readIntervalsBody<IntervalsActivity>(
          {
            id: ACTIVITY_ID,
            start_date_local: '2026-10-14T18:00:00',
            source: 'STRAVA',
            _note: 'STRAVA activities are not available via the API',
          },
          { icu_athlete_id: 'athlete-1' },
        ),
      );

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(client.getQueryData(activityKey)).toStrictEqual({
        isWithheldActivity: true,
        id: ACTIVITY_ID,
        source: 'strava',
        startTime: '18:00',
      });
    });
  });

  describe('cache', () => {
    const activityKey = intervalsKeys.activity('athlete-1', ACTIVITY_ID, true);

    it('is refetched when everything for the athlete is invalidated', async () => {
      connectIntervals();
      serve(activity());

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      await act(() =>
        client.invalidateQueries({
          queryKey: intervalsKeys.athlete('athlete-1'),
        }),
      );

      expect(mockGetActivities).toHaveBeenCalledTimes(2);
    });

    it("is dropped with the rest of the ['intervals'] prefix", async () => {
      connectIntervals();
      serve(activity());

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(client.getQueryData(activityKey)).toBeDefined();

      await act(() => removeIntervalsQueries(client));

      expect(client.getQueryData(activityKey)).toBeUndefined();
    });

    it('keeps the same refetch across renders', async () => {
      connectIntervals();
      serve(activity());

      const { result, rerender } = await renderDetails();
      const first = result.current.refetch;

      await rerender(undefined);

      expect(result.current.refetch).toBe(first);
    });

    it('refetches only this query on refetch', async () => {
      connectIntervals();
      serve(activity());

      const { result, client } = await renderDetails();

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          title: 'Popołudniowa jazda',
        }),
      );
      const otherKey = intervalsKeys.workout('athlete-1', 42, true);

      client.setQueryData(otherKey, { stale: true });
      const before = client.getQueryState(otherKey)?.dataUpdatedAt;

      serve(activity({ name: 'Nowa nazwa' }));
      await act(() => result.current.refetch());

      expect(mockGetActivities).toHaveBeenCalledTimes(2);
      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          title: 'Nowa nazwa',
        }),
      );
      expect(client.getQueryState(otherKey)?.dataUpdatedAt).toBe(before);
    });
  });

  describe('request', () => {
    const STORED_INTERVAL_FIELDS = [
      'icu_intervals.start_time',
      'icu_intervals.end_time',
      'icu_intervals.average_watts',
      'icu_intervals.intensity',
      'icu_intervals.zone',
    ];

    it("lists the activities from the day before the Activity's day to the day after and reads its intervals, each with only the fields Activity Details stores", async () => {
      connectIntervals();
      serve(activity());

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(mockGetActivities).toHaveBeenCalledTimes(1);
      expect(mockGetActivities).toHaveBeenCalledWith(
        'token-1',
        'athlete-1',
        {
          oldest: '2026-10-22',
          newest: '2026-10-24',
          fields: expect.arrayContaining([
            'id',
            'name',
            'type',
            'start_date_local',
            'source',
            'icu_average_watts',
            'icu_zone_times',
          ]),
        },
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
      expect(mockGetActivityIntervals).toHaveBeenCalledTimes(1);
      expect(mockGetActivityIntervals).toHaveBeenCalledWith(
        'token-1',
        ACTIVITY_ID,
        { fields: STORED_INTERVAL_FIELDS },
        expect.objectContaining({ signal: expect.any(AbortSignal) }),
      );
    });

    it('picks the Activity by its id from the others listed on its day', async () => {
      connectIntervals();
      mockGetActivities.mockResolvedValue([
        activity({ id: 'i1', name: 'Poranna jazda' }),
        activity({ name: 'Popołudniowa jazda' }),
        activity({ id: 'i2', name: 'Wieczorna jazda' }),
      ]);
      mockGetActivityIntervals.mockResolvedValue({});

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(result.current.query.data).toMatchObject({
        title: 'Popołudniowa jazda',
      });
    });

    it('reads nothing without an Activity', async () => {
      connectIntervals();

      const { result } = await renderHookWithClient(() =>
        useActivityDetails(null),
      );

      expect(result.current.query.isPending).toBe(true);
      expect(mockGetActivities).not.toHaveBeenCalled();
      expect(mockGetActivityIntervals).not.toHaveBeenCalled();
    });
  });

  describe('heart rate under the Health Data Consent', () => {
    const SCOPE_WITHOUT_WELLNESS = 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ';
    const HEART_RATE_FIELDS = ['average_heartrate', 'max_heartrate'];
    const RIDE_WITH_HEART_RATE = activity({
      average_heartrate: 146,
      max_heartrate: 178,
    });
    const HEART_RATE_METRICS = [
      { metric: 'averageHeartRate', value: 146 },
      { metric: 'maxHeartRate', value: 178 },
    ];

    function listedFields() {
      return mockGetActivities.mock.calls.at(-1)?.[2]?.fields;
    }

    it('asks for and shows the heart rate under a current consent record and Wellness access', async () => {
      const details = await shownDetailsOf(RIDE_WITH_HEART_RATE);

      expect(listedFields()).toEqual(expect.arrayContaining(HEART_RATE_FIELDS));
      expect(details.metrics).toEqual(
        expect.arrayContaining(HEART_RATE_METRICS),
      );
    });

    it('asks for and shows the heart rate under a current consent record without Wellness access', async () => {
      connectIntervals({ scope: SCOPE_WITHOUT_WELLNESS });
      serve(RIDE_WITH_HEART_RATE);

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(listedFields()).toEqual(expect.arrayContaining(HEART_RATE_FIELDS));
      expect(result.current.query.data).toMatchObject({
        metrics: expect.arrayContaining(HEART_RATE_METRICS),
      });
    });

    it.each([
      ['without a consent record', null],
      ['with a record for an older consent version', { consentVersion: 0 }],
    ])(
      'neither asks for nor shows the heart rate %s, and keeps the other metrics',
      async (_, healthDataConsent) => {
        connectIntervals({ healthDataConsent });
        serve(RIDE_WITH_HEART_RATE);

        const { result } = await renderDetails();

        await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
        expect(listedFields()).not.toEqual(
          expect.arrayContaining([expect.stringMatching(/heartrate/)]),
        );
        expect(result.current.query.data).toMatchObject({
          metrics: [
            { metric: 'ridingTime', value: 5520 },
            { metric: 'distance', value: 48_200 },
          ],
        });
      },
    );

    it('reads nothing while the consent record loads', async () => {
      connectIntervals({ healthDataConsent: 'loading' });
      serve(RIDE_WITH_HEART_RATE);

      const { result } = await renderDetails();

      expect(result.current.query.isPending).toBe(true);
      expect(mockGetActivities).not.toHaveBeenCalled();
      expect(mockGetActivityIntervals).not.toHaveBeenCalled();
    });

    it('drops the heart rate once the consent is withdrawn, without a restart', async () => {
      connectIntervals();
      serve(RIDE_WITH_HEART_RATE);

      const { result, rerender } = await renderDetails();

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          metrics: expect.arrayContaining(HEART_RATE_METRICS),
        }),
      );

      await act(() => setHealthDataConsentWithdrawn(true));
      await rerender(undefined);

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(listedFields()).not.toEqual(
        expect.arrayContaining([expect.stringMatching(/heartrate/)]),
      );
      expect(result.current.query.data).toMatchObject({
        metrics: [
          { metric: 'ridingTime', value: 5520 },
          { metric: 'distance', value: 48_200 },
        ],
      });
    });

    it('shows the heart rate once the consent is given, without a restart', async () => {
      connectIntervals({ healthDataConsent: null });
      serve(RIDE_WITH_HEART_RATE);

      const { result, rerender } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));

      connectIntervals();
      await rerender(undefined);

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          metrics: expect.arrayContaining(HEART_RATE_METRICS),
        }),
      );
    });
  });

  describe('Activity Profile under the Health Data Consent', () => {
    const POWER_RIDE = activity({
      icu_ftp: 250,
      icu_power_zones: [60, 80, 95, 105, 120, 150, 999],
    });
    const INTERVALS_WITH_INTENSITY_AND_WATTS: IntervalsActivityIntervals = {
      icu_intervals: [
        {
          start_time: 0,
          end_time: 600,
          intensity: 70,
          zone: 2,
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
    };

    function listedFields() {
      return mockGetActivities.mock.calls.at(-1)?.[2]?.fields;
    }

    function intervalFields() {
      return mockGetActivityIntervals.mock.calls.at(-1)?.[2]?.fields;
    }

    it("asks for the chart field and the intervals' intensity and zone with the consent", async () => {
      await shownDetailsOf(POWER_RIDE, INTERVALS_WITH_INTENSITY_AND_WATTS);

      expect(listedFields()).toEqual(
        expect.arrayContaining(['skyline_chart_bytes']),
      );
      expect(intervalFields()).toEqual(
        expect.arrayContaining([
          'icu_intervals.intensity',
          'icu_intervals.zone',
          'icu_intervals.average_watts',
        ]),
      );
    });

    it.each([
      ['without a consent record', null],
      ['with a record for an older consent version', { consentVersion: 0 }],
    ])(
      "leaves out the chart field and the intervals' intensity and zone %s, and draws the profile from measured watts at the Activity's own FTP and zones",
      async (_, healthDataConsent) => {
        connectIntervals({ healthDataConsent });
        serve(POWER_RIDE, INTERVALS_WITH_INTENSITY_AND_WATTS);

        const { result } = await renderDetails();

        await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
        expect(listedFields()).not.toEqual(
          expect.arrayContaining(['skyline_chart_bytes']),
        );
        expect(intervalFields()).toEqual([
          'icu_intervals.start_time',
          'icu_intervals.end_time',
          'icu_intervals.average_watts',
        ]);
        expect(result.current.query.data).toMatchObject({
          recorded: {
            intervals: [
              { startSeconds: 0, endSeconds: 600, intensity: 60, zone: 1 },
              { startSeconds: 600, endSeconds: 1800, intensity: 100, zone: 4 },
            ],
          },
        });
      },
    );

    it("redraws the profile from measured watts once the consent is withdrawn, without a restart, so no intensity or zone of Intervals.icu's stays on screen", async () => {
      connectIntervals();
      serve(POWER_RIDE, INTERVALS_WITH_INTENSITY_AND_WATTS);

      const { result, rerender } = await renderDetails();

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          recorded: { intervals: [{ intensity: 70, zone: 2 }, {}] },
        }),
      );

      await act(() => setHealthDataConsentWithdrawn(true));
      await rerender(undefined);

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          recorded: {
            intervals: [
              { intensity: 60, zone: 1 },
              { intensity: 100, zone: 4 },
            ],
          },
        }),
      );
      expect(intervalFields()).toEqual([
        'icu_intervals.start_time',
        'icu_intervals.end_time',
        'icu_intervals.average_watts',
      ]);
    });

    it('stores no chart field, interval intensity or zone without the consent, even when Intervals.icu sends them', async () => {
      connectIntervals({ healthDataConsent: null });
      serve(POWER_RIDE, INTERVALS_WITH_INTENSITY_AND_WATTS);

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));

      const stored = client.getQueryData(
        intervalsKeys.activity('athlete-1', ACTIVITY_ID, false),
      );

      expect(stored).toMatchObject({
        activity: {
          icu_intervals: [
            { start_time: 0, end_time: 600, average_watts: 150 },
            { start_time: 600, end_time: 1800, average_watts: 250 },
          ],
        },
      });
      expect(JSON.stringify(stored)).not.toMatch(
        /skyline_chart_bytes|intensity|"zone"|heartrate/,
      );
    });
  });

  describe('an Activity matched to a Garmin Activity', () => {
    const WITHHELD_START = '2026-10-23T08:30:00';
    const ROUTE_PATH = 'users/user-1/garminActivities/25085818414/route.json';
    const GARMIN_RIDE = garminActivity({
      startDateLocal: '2026-10-23T08:30:12',
      sport: 'GravelRide',
      name: '  Kampinos gravel ',
      deviceName: 'Garmin Edge 540',
      elapsedTimeSeconds: 6000,
      movingTimeSeconds: 5400,
      distanceMeters: 48_200,
      elevationGainMeters: 310,
      averagePowerWatts: 182,
      averageHeartRateBpm: 141,
      maxHeartRateBpm: 176,
      averageCadenceRpm: 84,
      routePath: ROUTE_PATH,
    });

    function withheldFromGarminConnect(
      fields: Partial<IntervalsActivity> = {},
    ) {
      return withheldGarminConnectActivity(WITHHELD_START, {
        id: ACTIVITY_ID,
        ...fields,
      });
    }

    function awaitingGarminMatch({
      query,
      garminSettled,
    }: ReturnType<typeof useActivityDetails>) {
      return awaitsGarminMatch(query.data, garminSettled);
    }

    const WITHHELD = {
      isWithheldActivity: true,
      id: ACTIVITY_ID,
      source: 'garminConnect',
      startTime: '8:30',
    };

    it("reads the Garmin Activities around the Activity's day", async () => {
      await loadedDetailsOf(withheldFromGarminConnect());

      expect(garminActivityRanges()).toContainEqual({
        oldest: ACTIVITY_DAY,
        newest: ACTIVITY_DAY,
      });
    });

    it('shows it in full from Garmin: name, sport, device line, every metric and the Route', async () => {
      showGarminActivities([GARMIN_RIDE]);

      expect(await loadedDetailsOf(withheldFromGarminConnect())).toEqual({
        isWithheldActivity: false,
        title: 'Kampinos gravel',
        type: 'GravelRide',
        startLocal: WITHHELD_START,
        garminDevice: 'Garmin Edge 540',
        metrics: [
          { metric: 'ridingTime', value: 5400 },
          { metric: 'distance', value: 48_200 },
          { metric: 'averagePower', value: 182 },
          { metric: 'averageHeartRate', value: 141 },
          { metric: 'maxHeartRate', value: 176 },
          { metric: 'cadence', value: 84 },
          { metric: 'elevationGain', value: 310 },
          { metric: 'elapsedTime', value: 6000 },
        ],
        recorded: {
          intervals: [],
          endSeconds: 0,
          icuFtp: null,
          icuZoneConfig: null,
          icuZoneTimes: null,
        },
        route: {
          activityId: ACTIVITY_ID,
          garminRoutePath: ROUTE_PATH,
          distanceMeters: 48_200,
          startLocal: WITHHELD_START,
          finishLocal: '2026-10-23T10:10:00',
        },
        pairedEventId: null,
      });
    });

    it('leaves out every metric Garmin did not send, and invents no load, intensity or zones', async () => {
      showGarminActivities([
        garminActivity({
          startDateLocal: WITHHELD_START,
          sport: 'Ride',
          name: 'Poranna jazda',
          movingTimeSeconds: undefined,
          distanceMeters: undefined,
        }),
      ]);

      expect(await loadedDetailsOf(withheldFromGarminConnect())).toMatchObject({
        isWithheldActivity: false,
        title: 'Poranna jazda',
        metrics: [],
        recorded: { intervals: [], icuZoneTimes: null },
        route: null,
      });
    });

    it('shows a Garmin run with the metrics of a Foot Activity, and no cadence', async () => {
      showGarminActivities([
        garminActivity({
          startDateLocal: WITHHELD_START,
          sport: 'Run',
          name: 'Bieg',
          movingTimeSeconds: 2700,
          distanceMeters: 9000,
          averagePowerWatts: 246,
          averageCadenceRpm: 86,
          elapsedTimeSeconds: 2760,
        }),
      ]);

      expect(await loadedDetailsOf(withheldFromGarminConnect())).toMatchObject({
        isWithheldActivity: false,
        metrics: [
          { metric: 'movingTime', value: 2700 },
          { metric: 'distance', value: 9000 },
          { metric: 'averagePower', value: 246 },
          { metric: 'elapsedTime', value: 2760 },
        ],
      });
    });

    it('shows a Garmin strength session its time alone, with no zero distance or power', async () => {
      showGarminActivities([
        garminActivity({
          startDateLocal: WITHHELD_START,
          sport: 'WeightTraining',
          name: 'Siłownia',
          movingTimeSeconds: 3480,
          distanceMeters: 0,
          averagePowerWatts: 0,
          elapsedTimeSeconds: 3480,
        }),
      ]);

      expect(await loadedDetailsOf(withheldFromGarminConnect())).toMatchObject({
        isWithheldActivity: false,
        metrics: [{ metric: 'time', value: 3480 }],
      });
    });

    it.each([
      [
        'an indoor ride, whose Garmin Activity has no Route file',
        { sport: 'Ride', routePath: undefined },
      ],
      ['a VirtualRide, even with a Route file', { sport: 'VirtualRide' }],
    ])('has no Route for %s', async (_, overrides) => {
      showGarminActivities([{ ...GARMIN_RIDE, ...overrides }]);

      expect(await loadedDetailsOf(withheldFromGarminConnect())).toMatchObject({
        isWithheldActivity: false,
        route: null,
      });
    });

    it('opens on the Race the Activity is paired to', async () => {
      showGarminActivities([GARMIN_RIDE]);

      expect(
        await loadedDetailsOf(
          withheldFromGarminConnect({ paired_event_id: 4242 }),
        ),
      ).toMatchObject({ isWithheldActivity: false, pairedEventId: 4242 });
    });

    it('matches by the Garmin id the Withheld Activity carries, however far apart the starts are', async () => {
      showGarminActivities([
        { ...GARMIN_RIDE, startDateLocal: '2026-10-23T11:00:00' },
      ]);

      expect(
        await loadedDetailsOf(
          withheldFromGarminConnect({ external_id: GARMIN_RIDE.id }),
        ),
      ).toMatchObject({ isWithheldActivity: false, title: 'Kampinos gravel' });
    });

    it('stays a Withheld Activity with no Garmin Activity to match', async () => {
      expect(await loadedDetailsOf(withheldFromGarminConnect())).toEqual(
        WITHHELD,
      );
    });

    it('keeps a Withheld Activity from Strava withheld, even at the same start', async () => {
      showGarminActivities([GARMIN_RIDE]);

      expect(
        await loadedDetailsOf(withheldFromGarminConnect({ source: 'STRAVA' })),
      ).toMatchObject({
        isWithheldActivity: true,
        source: 'strava',
      });
    });

    it('stays a Withheld Activity when the athlete uploaded the same ride by hand', async () => {
      connectIntervals();
      showGarminActivities([GARMIN_RIDE]);
      mockGetActivities.mockResolvedValue([
        withheldFromGarminConnect(),
        activity({
          id: 'i90002',
          name: 'Kampinos gravel',
          type: 'GravelRide',
          start_date_local: '2026-10-23T08:30:05',
          source: 'UPLOAD',
          device_name: 'Garmin Edge 540',
        }),
      ]);
      mockGetActivityIntervals.mockResolvedValue({});

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(result.current.query.data).toEqual(WITHHELD);
    });

    describe('near midnight, as its tile matches it', () => {
      const JUST_BEFORE_MIDNIGHT = '2026-10-23T23:59:00';

      it('leaves a Garmin Activity to the Withheld Activity just after midnight that starts nearer to it', async () => {
        connectIntervals();
        showGarminActivities([
          { ...GARMIN_RIDE, startDateLocal: '2026-10-24T00:00:00' },
        ]);
        serveListedByDay([
          withheldGarminConnectActivity(JUST_BEFORE_MIDNIGHT, {
            id: ACTIVITY_ID,
          }),
          withheldGarminConnectActivity('2026-10-24T00:00:30', {
            id: 'i90002',
          }),
        ]);

        const { result } = await renderDetails();

        await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
        expect(result.current.query.data).toEqual({
          ...WITHHELD,
          startTime: '23:59',
        });
      });

      it('takes a Garmin Activity from just after midnight when no Withheld Activity starts nearer', async () => {
        connectIntervals();
        showGarminActivities([
          { ...GARMIN_RIDE, startDateLocal: '2026-10-24T00:00:00' },
        ]);
        serveListedByDay([
          withheldGarminConnectActivity(JUST_BEFORE_MIDNIGHT, {
            id: ACTIVITY_ID,
          }),
        ]);

        const { result } = await renderDetails();

        await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
        expect(result.current.query.data).toMatchObject({
          isWithheldActivity: false,
          title: 'Kampinos gravel',
        });
      });

      it('stays a Withheld Activity when the athlete uploaded the same ride by hand just after midnight', async () => {
        connectIntervals();
        showGarminActivities([
          { ...GARMIN_RIDE, startDateLocal: '2026-10-23T23:59:30' },
        ]);
        serveListedByDay([
          withheldGarminConnectActivity(JUST_BEFORE_MIDNIGHT, {
            id: ACTIVITY_ID,
          }),
          activity({
            id: 'i90002',
            start_date_local: '2026-10-24T00:00:10',
            source: 'UPLOAD',
            device_name: 'Garmin Edge 540',
          }),
        ]);

        const { result } = await renderDetails();

        await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
        expect(result.current.query.data).toEqual({
          ...WITHHELD,
          startTime: '23:59',
        });
      });
    });

    it('turns back into a Withheld Activity when the Garmin Activities go, as when the consent is withdrawn', async () => {
      connectIntervals();
      showGarminActivities([GARMIN_RIDE]);
      serve(withheldFromGarminConnect());

      const { result, rerender } = await renderDetails();

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject({
          isWithheldActivity: false,
        }),
      );

      showGarminActivities([]);
      await rerender({});

      expect(result.current.query.data).toEqual(WITHHELD);
    });

    it('awaits the Garmin Activities before showing a Withheld Activity from Garmin Connect as withheld, so the screen does not flash it', async () => {
      connectIntervals();
      garminActivitiesNotSettled();
      serve(withheldFromGarminConnect());

      const { result, rerender } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(awaitingGarminMatch(result.current)).toBe(true);

      showGarminActivities([GARMIN_RIDE]);
      await rerender({});

      expect(awaitingGarminMatch(result.current)).toBe(false);
      expect(result.current.query.data).toMatchObject({
        isWithheldActivity: false,
      });
    });

    it.each([
      ['an Activity Intervals.icu shares', activity()],
      [
        'a Withheld Activity from Strava',
        withheldGarminConnectActivity(WITHHELD_START, { source: 'STRAVA' }),
      ],
    ])('never awaits Garmin for %s', async (_, listed) => {
      connectIntervals();
      garminActivitiesNotSettled();
      serve({ ...listed, id: ACTIVITY_ID });

      const { result } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(awaitingGarminMatch(result.current)).toBe(false);
    });

    it('stores only what matching needs from a Withheld Activity from Garmin Connect and the activities around its day', async () => {
      connectIntervals();
      mockGetActivities.mockResolvedValue([
        withheldFromGarminConnect({
          external_id: '25085818414',
          paired_event_id: 4242,
        }),
        activity({ id: 'i1', device_name: 'Garmin Edge 540', calories: 900 }),
      ]);
      mockGetActivityIntervals.mockResolvedValue({});

      const { result, client } = await renderDetails();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(
        client.getQueryData(
          intervalsKeys.activity('athlete-1', ACTIVITY_ID, true),
        ),
      ).toStrictEqual({
        ...WITHHELD,
        garminMatch: {
          pairedEventId: 4242,
          listedNearby: [
            {
              id: ACTIVITY_ID,
              start_date_local: WITHHELD_START,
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
});
