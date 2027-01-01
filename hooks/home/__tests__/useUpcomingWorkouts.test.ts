import {
  connectIntervals,
  disconnectIntervals,
  intervalsConnectionLoading,
} from '@/test-utils/intervalsConnection';

import {
  garminActivityRanges,
  showGarminActivities,
} from '@/test-utils/mockGarminActivities';

import { useUpcomingWorkouts } from '../useUpcomingWorkouts';
import { useToday } from '@/hooks/useToday';
import {
  type IntervalsCalendarEvent,
  getActivities,
  getAthleteSettings,
  getCalendarEvents,
} from '@/lib/intervalsApi';
import { intervalsKeys } from '@/lib/intervalsQueries';
import { addDays, toLocalDateString } from '@/lib/localDate';
import {
  garminActivity,
  withheldGarminConnectActivity,
} from '@/test-utils/garminActivities';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { act, waitFor } from '@testing-library/react-native';

jest.mock('@/hooks/useToday', () => ({
  useToday: jest.fn(),
}));

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getCalendarEvents: jest.fn(),
  getActivities: jest.fn(),
  getAthleteSettings: jest.fn(),
}));

const mockUseToday = jest.mocked(useToday);
const mockGetCalendarEvents = jest.mocked(getCalendarEvents);
const mockGetAthleteSettings = jest.mocked(getAthleteSettings);
const mockGetActivities = jest.mocked(getActivities);

function workoutScheduledToday(): IntervalsCalendarEvent {
  return {
    id: 1,
    category: 'WORKOUT',
    name: 'Intervals',
    start_date_local: `${toLocalDateString(new Date())}T08:00:00`,
  };
}

const ATHLETE_ZONES = [60, 80, 95, 110, 130, 160, 220];

function zoneTwoHourToday(): IntervalsCalendarEvent {
  return {
    ...workoutScheduledToday(),
    workout_doc: {
      duration: 3600,
      steps: [{ duration: 3600, power: { units: 'power_zone', value: 2 } }],
    },
  };
}

function mockZoneTwoHourToday() {
  mockGetCalendarEvents.mockImplementation(async (_token, _athlete, params) =>
    params?.category === 'NOTE' ? [] : [zoneTwoHourToday()],
  );
}

const ATHLETE_ZONE_2_BLOCK = {
  widthFraction: 1,
  minPct: 60,
  maxPct: 80,
  zone: 2,
};
const COGGAN_ZONE_2_BLOCK = {
  widthFraction: 1,
  minPct: 55,
  maxPct: 75,
  zone: 2,
};

describe('useUpcomingWorkouts', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseToday.mockReturnValue(toLocalDateString(new Date()));
    mockGetAthleteSettings.mockResolvedValue({});
    mockGetActivities.mockResolvedValue([]);
  });

  it('is unavailable and makes no API call when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    expect(result.current.availability).toBe('unavailable');
    expect(result.current.query.isPending).toBe(true);
    expect(mockGetCalendarEvents).not.toHaveBeenCalled();
    expect(mockGetActivities).not.toHaveBeenCalled();
    expect(mockGetAthleteSettings).not.toHaveBeenCalled();
  });

  it('is loading and makes no API call while the connection itself resolves', async () => {
    intervalsConnectionLoading();

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    expect(result.current.availability).toBe('loading');
    expect(mockGetCalendarEvents).not.toHaveBeenCalled();
  });

  it('is pending while the fetch is in flight', async () => {
    connectIntervals();
    mockGetCalendarEvents.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    expect(result.current.availability).toBe('available');
    expect(result.current.query.isPending).toBe(true);
  });

  it("reads the new day's list at midnight, and lists that day's Workout as today's", async () => {
    connectIntervals();
    const tomorrow = toLocalDateString(addDays(new Date(), 1));
    const dayAfterTomorrow = toLocalDateString(addDays(new Date(), 2));

    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) =>
        params?.category === 'NOTE' ? [] : [workoutScheduledToday()],
    );

    const { result, rerender } = await renderHookWithClient(() =>
      useUpcomingWorkouts(),
    );

    await waitFor(() =>
      expect(result.current.query.data).toMatchObject([
        { kind: 'workout', dayLabel: 'today', workout: { id: 1 } },
      ]),
    );

    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) =>
        params?.category === 'NOTE'
          ? []
          : [
              {
                ...workoutScheduledToday(),
                id: 2,
                start_date_local: `${tomorrow}T08:00:00`,
              },
            ],
    );
    mockUseToday.mockReturnValue(tomorrow);
    await rerender({});

    await waitFor(() =>
      expect(result.current.query.data).toMatchObject([
        {
          kind: 'workout',
          dayLabel: 'today',
          workout: { id: 2, date: tomorrow, status: 'planned' },
        },
      ]),
    );
    expect(mockGetCalendarEvents).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      expect.objectContaining({ newest: dayAfterTomorrow, category: 'NOTE' }),
      expect.anything(),
    );
  });

  it('fetches the Notes from 31 days before today to tomorrow', async () => {
    connectIntervals();
    mockGetCalendarEvents.mockResolvedValue([]);

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(mockGetCalendarEvents).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      {
        oldest: toLocalDateString(addDays(new Date(), -31)),
        newest: toLocalDateString(addDays(new Date(), 1)),
        category: 'NOTE',
      },
      expect.anything(),
    );
  });

  it("lists today's Race first, from the events call it already makes, so only the events and Notes calls go out", async () => {
    connectIntervals();
    const today = toLocalDateString(new Date());
    const race: IntervalsCalendarEvent = {
      id: 5,
      category: 'RACE_A',
      name: 'Mistrzostwa Polski',
      start_date_local: `${today}T00:00:00`,
      type: 'Ride',
    };

    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) =>
        params?.category === 'NOTE' ? [] : [workoutScheduledToday(), race],
    );

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() =>
      expect(result.current.query.data).toMatchObject([
        { kind: 'race', dayLabel: 'today', race: { id: 5, priority: 'A' } },
        { kind: 'workout', dayLabel: 'today', workout: { id: 1 } },
      ]),
    );
    expect(mockGetCalendarEvents).toHaveBeenCalledTimes(2);
  });

  it("lists today's Notes from the Notes call after today's Workouts", async () => {
    connectIntervals();
    const today = toLocalDateString(new Date());
    const note: IntervalsCalendarEvent = {
      id: 9,
      category: 'NOTE',
      name: 'Odżywianie',
      description: 'Dużo węgli',
      start_date_local: `${today}T00:00:00`,
    };

    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) =>
        params?.category === 'NOTE' ? [note] : [workoutScheduledToday()],
    );

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() =>
      expect(result.current.query.data).toMatchObject([
        { kind: 'workout', dayLabel: 'today', workout: { id: 1 } },
        {
          kind: 'note',
          dayLabel: 'today',
          note: { id: 9, name: 'Odżywianie', description: 'Dużo węgli' },
        },
      ]),
    );
  });

  it("lists today's Withheld Activity, as the list returns it, unpaired after today's Workout", async () => {
    connectIntervals();
    const today = toLocalDateString(new Date());

    mockGetCalendarEvents.mockResolvedValue([workoutScheduledToday()]);
    mockGetActivities.mockResolvedValue([
      {
        id: '20679555658',
        start_date_local: `${today}T18:00:00`,
        moving_time: 0,
        distance: 0,
        source: 'STRAVA',
      },
    ]);

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() =>
      expect(result.current.query.data).toEqual([
        {
          kind: 'workout',
          dayLabel: 'today',
          workout: {
            id: 1,
            name: 'Intervals',
            date: today,
            status: 'planned',
            blocks: [],
            completedWithWithheldActivity: null,
          },
        },
        {
          kind: 'activity',
          dayLabel: 'today',
          activity: {
            id: '20679555658',
            isWithheldActivity: true,
            date: today,
            source: 'strava',
            startTime: '18:00',
          },
        },
      ]),
    );
  });

  describe('a Withheld Activity matched to a Garmin Activity', () => {
    const today = toLocalDateString(new Date());
    const tomorrow = toLocalDateString(addDays(new Date(), 1));
    const MATCHED_RIDE = {
      kind: 'activity',
      dayLabel: 'today',
      activity: {
        id: 'i90001',
        date: today,
        name: 'Kampinos gravel',
        type: 'Ride',
        garminDevice: 'Garmin Edge 540',
        durationSeconds: 5400,
        distanceMeters: 48_200,
      },
    };

    beforeEach(() => {
      connectIntervals();
      mockGetCalendarEvents.mockResolvedValue([]);
      mockGetActivities.mockResolvedValue([
        withheldGarminConnectActivity(`${today}T07:00:00`),
      ]);
    });

    it("shows today's as the Garmin ride, reading Garmin Activities for today and tomorrow", async () => {
      showGarminActivities([
        garminActivity({ startDateLocal: `${today}T07:00:40` }),
      ]);

      const { result } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() =>
        expect(result.current.query.data).toEqual([MATCHED_RIDE]),
      );
      expect(garminActivityRanges()).toContainEqual({
        oldest: today,
        newest: tomorrow,
      });
    });

    it('fills the tile when the Garmin Activity arrives, without reading Intervals.icu again', async () => {
      const { result, rerender } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() =>
        expect(result.current.query.data).toEqual([
          expect.objectContaining({
            activity: expect.objectContaining({ isWithheldActivity: true }),
          }),
        ]),
      );

      showGarminActivities([
        garminActivity({ startDateLocal: `${today}T07:00:40` }),
      ]);
      await rerender({});

      expect(result.current.query.data).toEqual([MATCHED_RIDE]);
      expect(mockGetActivities).toHaveBeenCalledTimes(1);
    });
  });

  it('fails when the Notes call fails', async () => {
    connectIntervals();
    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) => {
        if (params?.category === 'NOTE') throw new Error('notes down');

        return [workoutScheduledToday()];
      },
    );

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.query.data).toBeUndefined();
  });

  it('refetches only the "Dziś i jutro" query, resolving once it settles', async () => {
    connectIntervals();
    mockGetCalendarEvents.mockResolvedValue([]);
    const upcomingKey = intervalsKeys.upcoming(
      'athlete-1',
      toLocalDateString(new Date()),
    );
    const otherKey = intervalsKeys.workout('athlete-1', 42, true);

    const { result, client } = await renderHookWithClient(() =>
      useUpcomingWorkouts(),
    );

    await waitFor(() => expect(result.current.query.data).toEqual([]));
    client.setQueryData(otherKey, { stale: true });
    const otherUpdatedAt = client.getQueryState(otherKey)?.dataUpdatedAt;

    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) =>
        params?.category === 'NOTE' ? [] : [workoutScheduledToday()],
    );
    await act(() => result.current.refetch());

    expect(client.getQueryData(upcomingKey)).toMatchObject({
      read: { events: [{ id: 1 }] },
    });
    expect(client.getQueryState(otherKey)?.dataUpdatedAt).toBe(otherUpdatedAt);
  });

  describe('Workout Profile zones', () => {
    it("draws a Workout's profile in the athlete's own zones", async () => {
      connectIntervals();
      mockGetAthleteSettings.mockResolvedValue({ powerZones: ATHLETE_ZONES });
      mockZoneTwoHourToday();

      const { result } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject([
          { workout: { blocks: [ATHLETE_ZONE_2_BLOCK] } },
        ]),
      );
    });

    it("falls back to Coggan's zones and still lists the Workout when the athlete settings fail", async () => {
      connectIntervals();
      mockGetAthleteSettings.mockRejectedValue(
        new Error('settings unavailable'),
      );
      mockZoneTwoHourToday();

      const { result } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject([
          { workout: { blocks: [COGGAN_ZONE_2_BLOCK] } },
        ]),
      );
    });

    it('reads the athlete settings once and reuses them on a refetch', async () => {
      connectIntervals();
      mockGetCalendarEvents.mockResolvedValue([]);

      const { result } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      await act(() => result.current.refetch());

      expect(mockGetAthleteSettings).toHaveBeenCalledTimes(1);
    });

    it("reads the athlete settings again after they failed, drawing the athlete's zones once they load", async () => {
      connectIntervals();
      mockGetAthleteSettings
        .mockRejectedValueOnce(new Error('settings down'))
        .mockResolvedValue({ powerZones: ATHLETE_ZONES });
      mockZoneTwoHourToday();

      const { result } = await renderHookWithClient(() =>
        useUpcomingWorkouts(),
      );

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject([
          { workout: { blocks: [COGGAN_ZONE_2_BLOCK] } },
        ]),
      );
      await act(() => result.current.refetch());

      await waitFor(() =>
        expect(result.current.query.data).toMatchObject([
          { workout: { blocks: [ATHLETE_ZONE_2_BLOCK] } },
        ]),
      );
      expect(mockGetAthleteSettings).toHaveBeenCalledTimes(2);
    });
  });

  it('is empty when connected but no events match', async () => {
    connectIntervals();
    mockGetCalendarEvents.mockResolvedValue([
      {
        id: 1,
        category: 'RACE',
        name: 'Race',
        start_date_local: '2026-07-25T08:00:00',
      },
    ]);

    const { result } = await renderHookWithClient(() => useUpcomingWorkouts());

    await waitFor(() => expect(result.current.query.data).toEqual([]));
  });
});
