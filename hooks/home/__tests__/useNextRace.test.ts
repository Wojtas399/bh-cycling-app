import { connectIntervals } from '@/test-utils/intervalsConnection';

import '@/test-utils/mockGarminActivities';

import { useNextRace } from '../useNextRace';
import { useUpcomingWorkouts } from '../useUpcomingWorkouts';
import { useToday } from '@/hooks/useToday';
import {
  type IntervalsCalendarEvent,
  getActivities,
  getAthleteSettings,
  getCalendarEvents,
} from '@/lib/intervalsApi';
import { intervalsKeys } from '@/lib/intervalsQueries';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { useIsFetching } from '@tanstack/react-query';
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
const mockGetActivities = jest.mocked(getActivities);
const mockGetAthleteSettings = jest.mocked(getAthleteSettings);

const TODAY = '2026-11-08';

function liveRaceBody(
  overrides: Partial<IntervalsCalendarEvent>,
): IntervalsCalendarEvent {
  return {
    id: 1,
    category: 'RACE_B',
    name: 'Gravel Race',
    start_date_local: '2026-11-13T00:00:00',
    type: 'Ride',
    color: '#ff2a0e',
    ...overrides,
  };
}

describe('useNextRace', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseToday.mockReturnValue(TODAY);
    connectIntervals();
  });

  it('reads the Races of the next 14 days in one call and counts down to the nearest', async () => {
    mockGetCalendarEvents.mockResolvedValue([
      liveRaceBody({
        id: 7,
        category: 'RACE_A',
        name: 'Mistrzostwa Polski',
        start_date_local: '2026-11-20T00:00:00',
      }),
    ]);

    const { result } = await renderHookWithClient(() => useNextRace());

    await waitFor(() =>
      expect(result.current.next).toEqual({
        race: {
          id: 7,
          name: 'Mistrzostwa Polski',
          priority: 'A',
          date: '2026-11-20',
          sport: 'Ride',
        },
        countdown: 12,
      }),
    );
    expect(mockGetCalendarEvents).toHaveBeenCalledTimes(1);
    expect(mockGetCalendarEvents).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      {
        oldest: '2026-11-08',
        newest: '2026-11-22',
        category: ['RACE_A', 'RACE_B', 'RACE_C'],
      },
      expect.anything(),
    );
  });

  it('gives nothing when no Race falls in the window', async () => {
    mockGetCalendarEvents.mockResolvedValue([]);

    const { result, client } = await renderHookWithClient(() => useNextRace());

    await waitFor(() =>
      expect(
        client.getQueryState(intervalsKeys.nextRace('athlete-1', TODAY))
          ?.status,
      ).toBe('success'),
    );
    expect(result.current.next).toBeUndefined();
  });

  it('has settled only once the Races have arrived', async () => {
    let resolveRaces: (events: IntervalsCalendarEvent[]) => void = () => {};

    mockGetCalendarEvents.mockReturnValue(
      new Promise(resolve => {
        resolveRaces = resolve;
      }),
    );

    const { result } = await renderHookWithClient(() => useNextRace());

    expect(result.current.settled).toBe(false);

    resolveRaces([]);

    await waitFor(() => expect(result.current.settled).toBe(true));
    expect(result.current.next).toBeUndefined();
  });

  it('has settled when the read fails, and stays settled while a refresh reads again', async () => {
    mockGetCalendarEvents.mockRejectedValueOnce(new Error('races down'));

    const { result, client } = await renderHookWithClient(() => ({
      ...useNextRace(),
      fetching: useIsFetching(),
    }));

    await waitFor(() => expect(result.current.fetching).toBe(0));
    expect(result.current.settled).toBe(true);

    let failRefresh: () => void = () => {};

    mockGetCalendarEvents.mockReturnValue(
      new Promise((_, reject) => {
        failRefresh = () => reject(new Error('races still down'));
      }),
    );

    const refresh = client.invalidateQueries({
      queryKey: intervalsKeys.nextRace('athlete-1', TODAY),
    });

    await waitFor(() => expect(result.current.fetching).toBe(1));
    expect(result.current.settled).toBe(true);
    expect(result.current.next).toBeUndefined();

    failRefresh();
    await act(() => refresh);
  });

  it('fails on its own, leaving "Dziś i jutro" to load', async () => {
    mockGetActivities.mockResolvedValue([]);
    mockGetAthleteSettings.mockResolvedValue({});
    mockGetCalendarEvents.mockImplementation(
      async (_token, _athlete, params) => {
        if (Array.isArray(params?.category)) throw new Error('races down');

        return [liveRaceBody({ start_date_local: `${TODAY}T00:00:00` })];
      },
    );

    const { result, client } = await renderHookWithClient(() => ({
      nextRace: useNextRace(),
      upcoming: useUpcomingWorkouts(),
    }));

    await waitFor(() =>
      expect(result.current.upcoming.query.data).toMatchObject([
        { kind: 'race', race: { id: 1 } },
      ]),
    );
    await waitFor(() =>
      expect(
        client.getQueryState(intervalsKeys.nextRace('athlete-1', TODAY))
          ?.status,
      ).toBe('error'),
    );
    expect(result.current.nextRace.next).toBeUndefined();
  });
});
