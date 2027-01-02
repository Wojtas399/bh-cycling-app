import { connectIntervals } from '@/test-utils/intervalsConnection';

import '@/test-utils/mockGarminActivities';

import { useProfileCard } from '../useProfileCard';
import type { ActivityOnDay } from '@/lib/activityDetails';
import {
  type IntervalsActivity,
  type IntervalsActivityIntervals,
  getActivities,
  getActivityIntervals,
  getAthleteSettings,
} from '@/lib/intervalsApi';
import { resolveRideSettings } from '@/lib/rideSettings';
import type { WorkoutStep } from '@/lib/workoutProfile';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { SKYLINE_CHART } from '@/test-utils/skylineChart';
import { waitFor } from '@testing-library/react-native';

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getActivities: jest.fn(),
  getActivityIntervals: jest.fn(),
  getAthleteSettings: jest.fn(),
}));

const mockGetActivities = jest.mocked(getActivities);
const mockGetActivityIntervals = jest.mocked(getActivityIntervals);
const mockGetAthleteSettings = jest.mocked(getAthleteSettings);

const CURRENT_FTP = 250;

const RECORDED_ACTIVITY: ActivityOnDay = {
  id: 'i196064284',
  day: '2026-10-23',
};

const PLAN_OF_10_MINUTES_AT_60_PCT_THEN_10_AT_100: WorkoutStep[] = [
  { duration: 600, power: { units: '%ftp', value: 60 } },
  { duration: 600, power: { units: '%ftp', value: 100 } },
];

const RIDE_DRAWING_A_600_S_PROFILE: IntervalsActivity = {
  id: RECORDED_ACTIVITY.id,
  name: 'Popołudniowa jazda',
  type: 'Ride',
  start_date_local: '2026-10-23T16:42:00',
  moving_time: 600,
  distance: 5000,
  skyline_chart_bytes: SKYLINE_CHART.power,
};

const INTERVALS_DRAWING_A_600_S_PROFILE: IntervalsActivityIntervals = {
  icu_intervals: [
    { start_time: 0, end_time: 300, intensity: 60, zone: 2 },
    { start_time: 300, end_time: 600, intensity: 100, zone: 4 },
  ],
};

function renderCardWithCurrentRideSettings(
  recordedActivity: ActivityOnDay | null,
) {
  return renderHookWithClient(() =>
    useProfileCard({
      rideSteps: PLAN_OF_10_MINUTES_AT_60_PCT_THEN_10_AT_100,
      rideSettings: resolveRideSettings({ ftp: CURRENT_FTP }),
      recordedActivity,
    }),
  );
}

const PLAN_ALONE = {
  durationSeconds: 1200,
  scale: { unit: 'watts' },
  recorded: null,
  planned: {
    summary: { durationSeconds: 1200, stepCount: 2, peakFtpPct: 100 },
    ftp: CURRENT_FTP,
    segments: [
      { startSeconds: 0, endSeconds: 600, maxPct: 60, maxWatts: 150, zone: 2 },
      {
        startSeconds: 600,
        endSeconds: 1200,
        maxPct: 100,
        maxWatts: 250,
        zone: 4,
      },
    ],
  },
};

beforeEach(() => {
  jest.clearAllMocks();
  connectIntervals();
  mockGetActivityIntervals.mockResolvedValue(INTERVALS_DRAWING_A_600_S_PROFILE);
});

describe('useProfileCard', () => {
  it('fetches nothing and shows the plan alone without a paired Activity', async () => {
    const { result } = await renderCardWithCurrentRideSettings(null);

    expect(result.current).toMatchObject(PLAN_ALONE);
    expect(mockGetActivities).not.toHaveBeenCalled();
    expect(mockGetActivityIntervals).not.toHaveBeenCalled();
  });

  it("shows the plan while the Activity loads, then the ride's strip below it, drawn from its detected intervals at the current FTP when the ride kept none of its own", async () => {
    let resolveListed: (activities: IntervalsActivity[]) => void = () => {};

    mockGetActivities.mockReturnValue(
      new Promise<IntervalsActivity[]>(resolve => {
        resolveListed = resolve;
      }),
    );

    const { result } =
      await renderCardWithCurrentRideSettings(RECORDED_ACTIVITY);

    await waitFor(() => expect(mockGetActivities).toHaveBeenCalled());
    expect(result.current).toMatchObject(PLAN_ALONE);

    resolveListed([RIDE_DRAWING_A_600_S_PROFILE]);

    await waitFor(() => expect(result.current?.recorded).not.toBeNull());
    expect(mockGetActivities).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      expect.objectContaining({ oldest: '2026-10-22', newest: '2026-10-24' }),
      expect.anything(),
    );
    expect(mockGetActivityIntervals).toHaveBeenCalledWith(
      'token-1',
      RECORDED_ACTIVITY.id,
      expect.anything(),
      expect.anything(),
    );
    expect(result.current?.durationSeconds).toBe(1200);
    expect(result.current?.recorded).toMatchObject({
      ftp: CURRENT_FTP,
      summary: { durationSeconds: 600 },
      segments: [
        {
          startSeconds: 0,
          endSeconds: 300,
          maxPct: 60,
          maxWatts: 150,
          zone: 2,
        },
        {
          startSeconds: 300,
          endSeconds: 600,
          maxPct: 100,
          maxWatts: 250,
          zone: 4,
        },
      ],
    });
  });

  it("lists the plan's time in zone above the ride's from intervals.icu", async () => {
    mockGetActivities.mockResolvedValue([
      {
        ...RIDE_DRAWING_A_600_S_PROFILE,
        icu_zone_times: [
          { id: 'Z1', secs: 30 },
          { id: 'Z2', secs: 290 },
          { id: 'Z4', secs: 280 },
          { id: 'SS', secs: 120 },
        ],
      },
    ]);
    const { result } =
      await renderCardWithCurrentRideSettings(RECORDED_ACTIVITY);

    await waitFor(() => expect(result.current?.recorded).not.toBeNull());

    expect(result.current?.timeInZone).toEqual([
      {
        zone: 1,
        planned: { seconds: 0, share: 0 },
        recorded: { seconds: 30, share: 0.05 },
      },
      {
        zone: 2,
        planned: { seconds: 600, share: 1 },
        recorded: { seconds: 290, share: expect.closeTo(0.483, 3) },
      },
      {
        zone: 4,
        planned: { seconds: 600, share: 1 },
        recorded: { seconds: 280, share: expect.closeTo(0.467, 3) },
      },
    ]);
  });

  it.each([
    ['measured by heart rate', SKYLINE_CHART.heartRate],
    ['without the chart field or measured watts', null],
  ])(
    "keeps the plan's profile and Time in Zone alone for a ride %s",
    async (_, skyline_chart_bytes) => {
      mockGetActivities.mockResolvedValue([
        {
          ...RIDE_DRAWING_A_600_S_PROFILE,
          skyline_chart_bytes,
          icu_zone_times: [{ id: 'Z2', secs: 600 }],
        },
      ]);

      const { result, client } =
        await renderCardWithCurrentRideSettings(RECORDED_ACTIVITY);

      await waitFor(() => expect(mockGetActivityIntervals).toHaveBeenCalled());
      await waitFor(() => expect(client.isFetching()).toBe(0));
      expect(result.current).toMatchObject({
        ...PLAN_ALONE,
        timeInZone: [
          { zone: 2, planned: { seconds: 600, share: 1 }, recorded: null },
          { zone: 4, planned: { seconds: 600, share: 1 }, recorded: null },
        ],
      });
    },
  );

  it('keeps the plan alone when the Activity fails to load', async () => {
    mockGetActivities.mockRejectedValue(new Error('offline'));

    const { result } =
      await renderCardWithCurrentRideSettings(RECORDED_ACTIVITY);

    await waitFor(() => expect(mockGetActivities).toHaveBeenCalled());
    expect(result.current).toMatchObject(PLAN_ALONE);
  });

  it("shows the plan at once, in watts, by the Workout's own Ride settings while the athlete's settings aren't cached", async () => {
    mockGetAthleteSettings.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() =>
      useProfileCard({
        rideSteps: PLAN_OF_10_MINUTES_AT_60_PCT_THEN_10_AT_100,
        rideSettings: resolveRideSettings({ ftp: CURRENT_FTP }),
        recordedActivity: null,
      }),
    );

    expect(result.current).toMatchObject(PLAN_ALONE);
    expect(mockGetAthleteSettings).not.toHaveBeenCalled();
  });

  it('has no card for a Workout whose steps draw no Workout Profile, as its tile has none', async () => {
    const { result } = await renderHookWithClient(() =>
      useProfileCard({
        rideSteps: [
          { duration: 600, power: { units: '%ftp', value: 60 } },
          { duration: 1800, hr: { units: '%hr', value: 75 } },
        ],
        rideSettings: resolveRideSettings({ ftp: CURRENT_FTP }),
        recordedActivity: null,
      }),
    );

    expect(result.current).toBeNull();
  });

  it("draws the card on Coggan's zones with no FTP when the Workout was read without the athlete's settings", async () => {
    const { result } = await renderHookWithClient(() =>
      useProfileCard({
        rideSteps: PLAN_OF_10_MINUTES_AT_60_PCT_THEN_10_AT_100,
        rideSettings: resolveRideSettings(null),
        recordedActivity: null,
      }),
    );

    expect(result.current?.scale.unit).toBe('ftpPct');
    expect(result.current?.planned?.ftp).toBeNull();
    expect(result.current?.planned?.power.unit).toBe('ftpPct');
  });
});
