import {
  connectIntervals,
  disconnectIntervals,
  intervalsConnectionLoading,
} from '@/test-utils/intervalsConnection';

import '@/test-utils/mockGarminWellness';

import {
  type WellnessDetailsState,
  useWellnessDetails,
} from '../useWellnessDetails';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { handleIntervalsAuthError } from '@/lib/handleIntervalsAuthError';
import { IntervalsApiError, getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import type { WellnessSectionKey } from '@/lib/wellnessDetails';
import { preferences } from '@/test-utils/preferences';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act, waitFor } from '@testing-library/react-native';

jest.mock('@/hooks/usePreferences', () => ({
  usePreferences: jest.fn(),
}));

jest.mock('@/hooks/useToday', () => ({
  useToday: jest.fn(),
}));

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getWellnessRange: jest.fn(),
}));

const mockUseToday = jest.mocked(useToday);
const mockGetWellnessRange = jest.mocked(getWellnessRange);

const TODAY = '2026-12-07';

const HOUR = 3600;
const SEVEN_AND_A_HALF_HOURS = 27_000;
const EIGHT_HOURS = 28_800;

const A_YEAR_OF_NIGHTS = [
  { id: '2026-01-12', sleepSecs: 30_600 },
  { id: '2026-09-08', sleepSecs: 25_200 },
  { id: '2026-10-26', sleepSecs: 21_600 },
  { id: '2026-10-27', sleepSecs: SEVEN_AND_A_HALF_HOURS },
  { id: '2026-11-20', sleepSecs: null, hrv: 50 },
  { id: '2026-12-01' },
  { id: '2026-12-06', sleepSecs: EIGHT_HOURS },
];

const SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR = 'ACTIVITY:READ,CALENDAR:READ';

const NEEDS_REAUTHORIZATION = {
  status: 'needsScope',
  prompt: 'needsReauthorization',
};

function mockWellnessPreference(loading: boolean, wellnessEnabled: boolean) {
  jest
    .mocked(usePreferences)
    .mockReturnValue(preferences({ loading, wellnessEnabled }));
}

function turnWellnessOn() {
  mockWellnessPreference(false, true);
}

function turnWellnessOff() {
  mockWellnessPreference(false, false);
}

function preferencesLoading() {
  mockWellnessPreference(true, false);
}

function sectionOf(state: WellnessDetailsState, key: WellnessSectionKey) {
  return state.status === 'ready'
    ? state.sections.find(section => section.key === key)
    : undefined;
}

async function refetchAndSettle(hook: {
  result: { current: { refetch: () => Promise<void> } };
}) {
  await act(() => hook.result.current.refetch());
  await settleQueries();
}

async function renderSettled() {
  const rendered = await renderHookWithClient(() => useWellnessDetails());

  await waitFor(() =>
    expect(rendered.result.current.state.status).not.toBe('loading'),
  );

  return rendered;
}

describe('useWellnessDetails', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockUseToday.mockReturnValue(TODAY);
    turnWellnessOn();
  });

  it('asks to connect, and asks for nothing, when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'notConnected' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks to connect, and asks for nothing, once the token is known to be bad', async () => {
    connectIntervals();
    setNeedsReconnect(true);

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'notConnected' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the connection itself resolves', async () => {
    intervalsConnectionLoading();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading, and asks for nothing, while the Wellness switch loads', async () => {
    connectIntervals();
    preferencesLoading();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('says Wellness is off, and asks for nothing, with Wellness off', async () => {
    connectIntervals();
    turnWellnessOff();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'off' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('says Wellness is off when it is turned off while the screen is open, even with a year read earlier', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result, rerender } = await renderSettled();

    turnWellnessOff();
    await rerender({});

    expect(result.current.state).toEqual({ status: 'off' });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('says Wellness is off, and shows no consent prompt, without a consent record while Wellness is off', async () => {
    connectIntervals({ healthDataConsent: null });
    turnWellnessOff();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'off' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('reads Wellness once the athlete turns it on, without a restart', async () => {
    connectIntervals();
    turnWellnessOff();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result, rerender } = await renderHookWithClient(() =>
      useWellnessDetails(),
    );

    turnWellnessOn();
    await rerender({});

    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'ready' }),
    );
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('asks for the Health Data Consent, and asks for nothing, without a consent record', async () => {
    connectIntervals({ healthDataConsent: null });

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({
      status: 'needsScope',
      prompt: 'needsConsent',
    });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the consent record resolves', async () => {
    connectIntervals({ healthDataConsent: 'loading' });

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks only to authorize again, and asks for nothing, when a consent is recorded but the stored scope lacks Wellness', async () => {
    connectIntervals({ scope: SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR });

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual(NEEDS_REAUTHORIZATION);
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks only to authorize again when the read is refused for its scope, without retrying it or the global reconnect', async () => {
    connectIntervals();
    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(403));

    const { result } = await renderSettled();

    expect(result.current.state).toEqual(NEEDS_REAUTHORIZATION);
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
    expect(handleIntervalsAuthError).not.toHaveBeenCalled();
  });

  it('fails with a retry when the read fails for any other reason', async () => {
    connectIntervals();
    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'error' });
  });

  it('refetch retries a failed read', async () => {
    connectIntervals();
    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));

    const hook = await renderSettled();

    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);
    await refetchAndSettle(hook);

    expect(hook.result.current.state).toMatchObject({ status: 'ready' });
  });

  it('keeps the sections when a refetch fails', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const hook = await renderSettled();
    const loaded = hook.result.current.state;

    mockGetWellnessRange.mockRejectedValue(new Error('Network request failed'));
    await refetchAndSettle(hook);

    expect(mockGetWellnessRange).toHaveBeenCalledTimes(2);
    expect(loaded.status).toBe('ready');
    expect(hook.result.current.state).toEqual(loaded);
  });

  it('is loading while the year is on its way', async () => {
    connectIntervals();
    mockGetWellnessRange.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('reads the year again on pull to refresh', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderHookWithClient(() => ({
      details: useWellnessDetails(),
      refresh: useIntervalsRefresh().refresh,
    }));

    await waitFor(() =>
      expect(result.current.details.state.status).toBe('ready'),
    );

    mockGetWellnessRange.mockResolvedValue([
      ...A_YEAR_OF_NIGHTS,
      { id: TODAY, sleepSecs: SEVEN_AND_A_HALF_HOURS },
    ]);
    await act(() => result.current.refresh());

    expect(mockGetWellnessRange).toHaveBeenCalledTimes(2);
    expect(sectionOf(result.current.details.state, 'sleep')).toMatchObject({
      latest: { date: TODAY, value: SEVEN_AND_A_HALF_HOURS },
    });
  });

  it('opens on 6 weeks of Sleep, with its latest night and average, from a year read once with only the fields the screen needs', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderSettled();

    expect(result.current.range).toBe('6w');
    expect(sectionOf(result.current.state, 'sleep')).toEqual({
      key: 'sleep',
      weeks: null,
      days: [
        { date: '2026-10-27', value: SEVEN_AND_A_HALF_HOURS },
        { date: '2026-12-06', value: EIGHT_HOURS },
      ],
      latest: { date: '2026-12-06', value: EIGHT_HOURS },
      average: 27_900,
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
    expect(mockGetWellnessRange).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      {
        oldest: '2025-12-08',
        newest: TODAY,
        fields: [
          'id',
          'readiness',
          'sleepSecs',
          'sleepScore',
          'hrv',
          'hrvSDNN',
          'restingHR',
        ],
      },
      expect.anything(),
    );
  });

  it('shows Readiness, Sleep, Sleep Score, HRV and resting heart rate in the card’s order, each with its days, latest value and average in range', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      {
        id: '2026-10-01',
        readiness: 10,
        sleepSecs: 10_800,
        sleepScore: 10,
        hrv: 10,
        restingHR: 90,
      },
      {
        id: '2026-11-30',
        readiness: 70,
        sleepSecs: 25_200,
        sleepScore: 80,
        hrv: 50,
        restingHR: 48,
      },
      {
        id: '2026-12-01',
        readiness: 80,
        sleepSecs: EIGHT_HOURS,
        sleepScore: 90,
        hrv: 60,
        restingHR: 46,
      },
      { id: '2026-12-02', readiness: null, restingHR: 47 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({
      status: 'ready',
      sections: [
        {
          key: 'readiness',
          days: [
            { date: '2026-11-30', value: 70 },
            { date: '2026-12-01', value: 80 },
          ],
          latest: { date: '2026-12-01', value: 80 },
          average: 75,
        },
        {
          key: 'sleep',
          weeks: null,
          days: [
            { date: '2026-11-30', value: 25_200 },
            { date: '2026-12-01', value: EIGHT_HOURS },
          ],
          latest: { date: '2026-12-01', value: EIGHT_HOURS },
          average: 27_000,
        },
        {
          key: 'sleepScore',
          days: [
            { date: '2026-11-30', value: 80 },
            { date: '2026-12-01', value: 90 },
          ],
          latest: { date: '2026-12-01', value: 90 },
          average: 85,
        },
        {
          key: 'hrv',
          kind: 'rmssd',
          days: [
            { date: '2026-11-30', value: 50 },
            { date: '2026-12-01', value: 60 },
          ],
          latest: { date: '2026-12-01', value: 60 },
          average: 55,
        },
        {
          key: 'restingHr',
          days: [
            { date: '2026-11-30', value: 48 },
            { date: '2026-12-01', value: 46 },
            { date: '2026-12-02', value: 47 },
          ],
          latest: { date: '2026-12-02', value: 47 },
          average: 47,
        },
      ],
    });
  });

  it.each([
    [
      'rMSSD only',
      [
        { id: '2026-12-01', hrv: 50 },
        { id: '2026-12-02', hrv: 60 },
      ],
      'rmssd',
      [
        { date: '2026-12-01', value: 50 },
        { date: '2026-12-02', value: 60 },
      ],
    ],
    [
      'SDNN only',
      [
        { id: '2026-12-01', hrvSDNN: 40 },
        { id: '2026-12-02', hrvSDNN: 45 },
      ],
      'sdnn',
      [
        { date: '2026-12-01', value: 40 },
        { date: '2026-12-02', value: 45 },
      ],
    ],
    [
      'a switch from an rMSSD device to an SDNN one',
      [
        { id: '2026-11-29', hrv: 50 },
        { id: '2026-11-30', hrv: 55 },
        { id: '2026-12-01', hrvSDNN: 40 },
        { id: '2026-12-02', hrvSDNN: 45 },
      ],
      'sdnn',
      [
        { date: '2026-12-01', value: 40 },
        { date: '2026-12-02', value: 45 },
      ],
    ],
    [
      'a switch from an SDNN device to an rMSSD one',
      [
        { id: '2026-11-29', hrvSDNN: 40 },
        { id: '2026-11-30', hrvSDNN: 45 },
        { id: '2026-12-01', hrv: 50 },
        { id: '2026-12-02', hrv: 55 },
      ],
      'rmssd',
      [
        { date: '2026-12-01', value: 50 },
        { date: '2026-12-02', value: 55 },
      ],
    ],
    [
      'both kinds on the latest HRV day',
      [
        { id: '2026-11-30', hrvSDNN: 40 },
        { id: '2026-12-01', hrv: 50, hrvSDNN: 42 },
        { id: '2026-12-02', restingHR: 47 },
      ],
      'rmssd',
      [{ date: '2026-12-01', value: 50 }],
    ],
    [
      'both kinds on an earlier day and SDNN only on the latest',
      [
        { id: '2026-11-30', hrv: 50, hrvSDNN: 42 },
        { id: '2026-12-01', hrvSDNN: 40 },
      ],
      'sdnn',
      [
        { date: '2026-11-30', value: 42 },
        { date: '2026-12-01', value: 40 },
      ],
    ],
  ])(
    'follows the HRV kind of the latest HRV day, and leaves out days of the other kind, with %s',
    async (_name, rows, kind, days) => {
      connectIntervals();
      mockGetWellnessRange.mockResolvedValue(rows);

      const { result } = await renderSettled();

      expect(sectionOf(result.current.state, 'hrv')).toMatchObject({
        kind,
        days,
      });
    },
  );

  it('takes the HRV kind from the latest HRV day of the year read, even when the range has none', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-09-15', hrvSDNN: 40 },
      { id: '2026-12-02', restingHR: 47 },
    ]);

    const { result } = await renderSettled();

    expect(sectionOf(result.current.state, 'hrv')).toEqual({
      key: 'hrv',
      kind: 'sdnn',
      days: [],
      latest: null,
      average: null,
    });
  });

  it('slices the other ranges from the same read, with only the nights that have Sleep and their average', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderSettled();

    await act(async () => result.current.setRange('3m'));

    expect(sectionOf(result.current.state, 'sleep')).toEqual({
      key: 'sleep',
      weeks: null,
      days: [
        { date: '2026-09-08', value: 25_200 },
        { date: '2026-10-26', value: 21_600 },
        { date: '2026-10-27', value: SEVEN_AND_A_HALF_HOURS },
        { date: '2026-12-06', value: EIGHT_HOURS },
      ],
      latest: { date: '2026-12-06', value: EIGHT_HOURS },
      average: 25_650,
    });

    await act(async () => result.current.setRange('1y'));

    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      average: 26_640,
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('shows Sleep on 1 year as Monday-to-Sunday weeks, each the average of its nights with Sleep, with no week where none has it, and the range average still over the nights', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-11-15', sleepSecs: 9 * HOUR },
      { id: '2026-11-18', sleepSecs: null, restingHR: 50 },
      { id: '2026-11-23', sleepSecs: 7 * HOUR },
      { id: '2026-11-29', sleepSecs: 8 * HOUR },
      { id: '2026-11-30', sleepSecs: 6 * HOUR },
      { id: TODAY, sleepSecs: 5 * HOUR },
    ]);

    const { result } = await renderSettled();

    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      weeks: null,
    });

    await act(async () => result.current.setRange('1y'));

    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      weeks: [
        { firstDay: '2026-11-09', lastDay: '2026-11-15', average: 9 * HOUR },
        { firstDay: '2026-11-23', lastDay: '2026-11-29', average: 7.5 * HOUR },
        { firstDay: '2026-11-30', lastDay: '2026-12-06', average: 6 * HOUR },
        { firstDay: TODAY, lastDay: TODAY, average: 5 * HOUR },
      ],
      average: 7 * HOUR,
    });
  });

  it('cuts the first and last weeks of 1 year at the range’s ends, and leaves out nights before it', async () => {
    connectIntervals();
    mockUseToday.mockReturnValue('2026-12-09');
    mockGetWellnessRange.mockResolvedValue([
      { id: '2025-12-09', sleepSecs: 4 * HOUR },
      { id: '2025-12-10', sleepSecs: 8 * HOUR },
      { id: '2026-12-08', sleepSecs: 6 * HOUR },
    ]);

    const { result } = await renderSettled();

    await act(async () => result.current.setRange('1y'));

    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      weeks: [
        { firstDay: '2025-12-10', lastDay: '2025-12-14', average: 8 * HOUR },
        { firstDay: '2026-12-07', lastDay: '2026-12-09', average: 6 * HOUR },
      ],
    });
  });

  it('holds no day until one is held, then reads only the held section for it, with no value where the day has none, until let go', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      {
        id: '2026-12-01',
        readiness: 60,
        sleepSecs: 7 * HOUR,
        sleepScore: 80,
        hrv: 50,
        restingHR: 48,
      },
      { id: '2026-12-02', readiness: 70, hrvSDNN: 30, restingHR: 46 },
      { id: '2026-12-06', hrv: 55 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.held).toBeNull();

    await act(async () =>
      result.current.hold({ section: 'restingHr', day: '2026-12-02' }),
    );

    expect(result.current.held).toEqual({
      section: 'restingHr',
      day: '2026-12-02',
      reading: { firstDay: '2026-12-02', lastDay: '2026-12-02', value: 46 },
    });

    await act(async () =>
      result.current.hold({ section: 'sleep', day: '2026-12-02' }),
    );

    expect(result.current.held).toEqual({
      section: 'sleep',
      day: '2026-12-02',
      reading: { firstDay: '2026-12-02', lastDay: '2026-12-02', value: null },
    });

    await act(async () => result.current.hold(null));

    expect(result.current.held).toBeNull();
  });

  it('reads Sleep on 1 year for the held day’s week, from its average, and no value in a week without Sleep, while another section reads the day', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-11-23', sleepSecs: 7 * HOUR },
      { id: '2026-11-25', restingHR: 47 },
      { id: '2026-11-29', sleepSecs: 8 * HOUR },
      { id: TODAY, sleepSecs: 5 * HOUR },
    ]);

    const { result } = await renderSettled();
    const holdSleep = (day: string) =>
      act(async () => result.current.hold({ section: 'sleep', day }));

    await act(async () => result.current.setRange('1y'));
    await holdSleep('2026-11-25');

    expect(result.current.held?.reading).toEqual({
      firstDay: '2026-11-23',
      lastDay: '2026-11-29',
      value: 7.5 * HOUR,
    });

    await holdSleep('2026-11-18');

    expect(result.current.held?.reading).toEqual({
      firstDay: '2026-11-16',
      lastDay: '2026-11-22',
      value: null,
    });

    await holdSleep(TODAY);

    expect(result.current.held?.reading).toEqual({
      firstDay: TODAY,
      lastDay: TODAY,
      value: 5 * HOUR,
    });

    await act(async () =>
      result.current.hold({ section: 'restingHr', day: '2026-11-25' }),
    );

    expect(result.current.held?.reading).toEqual({
      firstDay: '2026-11-25',
      lastDay: '2026-11-25',
      value: 47,
    });
  });

  it('lets go of the held day when the range changes, so no day outside the new range stays held', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderSettled();

    await act(async () => result.current.setRange('1y'));
    await act(async () =>
      result.current.hold({ section: 'sleep', day: '2026-01-12' }),
    );
    await act(async () => result.current.setRange('6w'));

    expect(result.current.held).toBeNull();
  });

  it('holds nothing while the screen has no sections to read', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([]);

    const { result } = await renderSettled();

    await act(async () =>
      result.current.hold({ section: 'readiness', day: TODAY }),
    );

    expect(result.current.held).toBeNull();
  });

  it('opens on 6 weeks again on the next visit, whatever range the last one ended on', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const firstVisit = await renderSettled();

    await act(async () => firstVisit.result.current.setRange('1y'));
    await firstVisit.unmount();

    const { result } = await renderHookWithClient(() => useWellnessDetails(), {
      client: firstVisit.client,
    });

    expect(result.current.range).toBe('6w');
  });

  it('shows no average from a single night in range', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-06', sleepSecs: EIGHT_HOURS },
    ]);

    const { result } = await renderSettled();

    expect(sectionOf(result.current.state, 'sleep')).toEqual({
      key: 'sleep',
      weeks: null,
      days: [{ date: '2026-12-06', value: EIGHT_HOURS }],
      latest: { date: '2026-12-06', value: EIGHT_HOURS },
      average: null,
    });
  });

  it('is empty in a range without any Wellness, while a longer range has some', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-09-15', sleepSecs: 25_200 },
      { id: '2026-10-01', sleepSecs: 27_000 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });

    await act(async () => result.current.setRange('3m'));

    expect(result.current.state).toMatchObject({ status: 'ready' });
  });

  it('keeps every section with no values in range, empty, while one section has some', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-01', restingHR: 46 },
      { id: '2026-12-02', restingHR: 48 },
    ]);

    const { result } = await renderSettled();
    const nothing = { days: [], latest: null, average: null };

    expect(result.current.state).toEqual({
      status: 'ready',
      sections: [
        { key: 'readiness', ...nothing },
        { key: 'sleep', weeks: null, ...nothing },
        { key: 'sleepScore', ...nothing },
        { key: 'hrv', kind: null, ...nothing },
        {
          key: 'restingHr',
          days: [
            { date: '2026-12-01', value: 46 },
            { date: '2026-12-02', value: 48 },
          ],
          latest: { date: '2026-12-02', value: 48 },
          average: 47,
        },
      ],
    });
  });

  it.each([
    ['no rows', []],
    [
      'rows without any value',
      [
        {
          id: '2026-12-06',
          readiness: null,
          sleepSecs: null,
          sleepScore: null,
          hrv: null,
          hrvSDNN: null,
          restingHR: null,
        },
        { id: '2026-12-07' },
      ],
    ],
  ])('is empty when the year has %s', async (_name, rows) => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(rows);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });
  });

  it('leaves out the range selector and pull to refresh while asking to connect', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.chartArea).toBeNull();
  });

  it('leaves out the range selector and pull to refresh with Wellness off', async () => {
    connectIntervals();
    turnWellnessOff();

    const { result } = await renderHookWithClient(() => useWellnessDetails());

    expect(result.current.chartArea).toBeNull();
  });

  it.each([
    [
      'loading',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockReturnValue(new Promise(() => {}));
      },
    ],
    ['needsScope', () => connectIntervals({ healthDataConsent: null })],
    [
      'error',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));
      },
    ],
    [
      'empty',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockResolvedValue([]);
      },
    ],
    [
      'ready',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);
      },
    ],
  ])(
    "shows the range selector and pull to refresh over the screen's %s state",
    async (status, arrange) => {
      arrange();

      const { result } = await renderHookWithClient(() => useWellnessDetails());

      await waitFor(() => expect(result.current.state.status).toBe(status));
      expect(result.current.chartArea).toEqual(result.current.state);
    },
  );
});
