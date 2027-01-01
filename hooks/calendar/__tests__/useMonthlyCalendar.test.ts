import { connectIntervals } from '@/test-utils/intervalsConnection';

import '@/test-utils/mockGarminActivities';

import { useMonthlyCalendar } from '../useMonthlyCalendar';
import {
  getActivities,
  getAthleteSettings,
  getCalendarEvents,
} from '@/lib/intervalsApi';
import { intervalsKeys } from '@/lib/intervalsQueries';
import {
  endOfMonth,
  startOfMonth,
  toLocalDateString,
  toYearMonth,
} from '@/lib/localDate';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { act, waitFor } from '@testing-library/react-native';

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getCalendarEvents: jest.fn(),
  getActivities: jest.fn(),
  getAthleteSettings: jest.fn(),
}));

const mockGetCalendarEvents = jest.mocked(getCalendarEvents);
const mockGetActivities = jest.mocked(getActivities);
const mockGetAthleteSettings = jest.mocked(getAthleteSettings);

describe('useMonthlyCalendar', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    connectIntervals();
    mockGetAthleteSettings.mockResolvedValue({});
    mockGetCalendarEvents.mockResolvedValue([]);
    mockGetActivities.mockResolvedValue([]);
  });

  afterEach(() => jest.useRealTimers());

  it('exposes the visible calendar month and fetches it', async () => {
    const { result, client } = await renderHookWithClient(() =>
      useMonthlyCalendar(),
    );

    await waitFor(() => expect(result.current.query.data).toBeDefined());

    const now = new Date();

    expect(result.current.month).toEqual(startOfMonth(now));
    expect(
      Object.keys(result.current.query.data?.itemsByDate ?? {}),
    ).toHaveLength(endOfMonth(now).getDate());
    expect(
      client.getQueryData(intervalsKeys.month('athlete-1', toYearMonth(now))),
    ).toBeDefined();
  });

  it('opens on and fetches the month containing a starting date', async () => {
    const { result } = await renderHookWithClient(() =>
      useMonthlyCalendar(new Date(2021, 1, 17)),
    );

    await waitFor(() => expect(result.current.query.data).toBeDefined());

    expect(toLocalDateString(result.current.month)).toBe('2021-02-01');
    expect(
      Object.keys(result.current.query.data?.itemsByDate ?? {}),
    ).toHaveLength(28);
    expect(mockGetCalendarEvents).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      { oldest: '2021-01-25', newest: '2021-03-07' },
      expect.anything(),
    );
  });

  it('goToNextMonth/goToPreviousMonth step by calendar month', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date(2026, 11, 15, 12));

    const { result } = await renderHookWithClient(() => useMonthlyCalendar());

    await waitFor(() => expect(result.current.query.data).toBeDefined());

    expect(toLocalDateString(result.current.month)).toBe('2026-12-01');

    await act(async () => result.current.goToNextMonth());
    await waitFor(() => expect(result.current.query.data).toBeDefined());

    expect(toLocalDateString(result.current.month)).toBe('2027-01-01');

    await act(async () => result.current.goToPreviousMonth());

    expect(toLocalDateString(result.current.month)).toBe('2026-12-01');
  });

  it("goToToday goes back to today's month", async () => {
    const { result } = await renderHookWithClient(() =>
      useMonthlyCalendar(new Date(2021, 1, 17)),
    );

    expect(result.current.showsToday).toBe(false);

    await act(async () => result.current.goToToday());

    expect(result.current.month).toEqual(startOfMonth(new Date()));
    expect(result.current.showsToday).toBe(true);
  });
});
