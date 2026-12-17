import {
  connectIntervals,
  disconnectIntervals,
  intervalsConnectionLoading,
} from '@/test-utils/intervalsConnection';

import { useWeightChart } from '../useWeightChart';
import { useWeightCard } from '@/hooks/home/useWeightCard';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { handleIntervalsAuthError } from '@/lib/handleIntervalsAuthError';
import { IntervalsApiError, getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { preferences } from '@/test-utils/preferences';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { onlineManager } from '@tanstack/react-query';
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
const enterWeight = jest.fn();
const mockGetWellnessRange = jest.mocked(getWellnessRange);

const TODAY = '2026-12-07';

const FIRST_DAY_OF_3M = '2026-09-08';

const SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR = 'ACTIVITY:READ,CALENDAR:READ';

const NEEDS_REAUTHORIZATION = {
  status: 'needsScope',
  prompt: 'needsReauthorization',
};

const A_YEAR_OF_WEEKLY_WEIGH_INS = [
  { id: '2026-01-12', weight: 78.2 },
  { id: '2026-09-07', weight: 75.0 },
  { id: FIRST_DAY_OF_3M, weight: 74.6 },
  { id: '2026-10-20' },
  { id: '2026-11-03', weight: null },
  { id: '2026-11-20', weight: 73.1 },
  { id: '2026-12-03', weight: 72.4 },
];

function mockWeightPreference(loading: boolean, weightEnabled: boolean) {
  jest
    .mocked(usePreferences)
    .mockReturnValue(preferences({ loading, weightEnabled }));
}

function turnWeightOn() {
  mockWeightPreference(false, true);
}

function turnWeightOff() {
  mockWeightPreference(false, false);
}

function preferencesLoading() {
  mockWeightPreference(true, false);
}

async function refetchAndSettle(hook: {
  result: { current: { refetch: () => Promise<void> } };
}) {
  await act(() => hook.result.current.refetch());
  await settleQueries();
}

async function renderSettled() {
  const rendered = await renderHookWithClient(() =>
    useWeightChart(enterWeight),
  );

  await waitFor(() =>
    expect(rendered.result.current.state.status).not.toBe('loading'),
  );

  return rendered;
}

describe('useWeightChart', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockUseToday.mockReturnValue(TODAY);
    turnWeightOn();
  });

  afterEach(() => {
    onlineManager.setOnline(true);
  });

  it('asks to connect, and asks for nothing, when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'notConnected' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks to connect, and asks for nothing, once the token is known to be bad', async () => {
    connectIntervals();
    setNeedsReconnect(true);

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'notConnected' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the connection itself resolves', async () => {
    intervalsConnectionLoading();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading, and asks for nothing, while the Weight preference loads', async () => {
    connectIntervals();
    preferencesLoading();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('says Weight is off, and asks for nothing, with Weight off, even a year read earlier', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result, rerender } = await renderSettled();

    turnWeightOff();
    await rerender({});

    expect(result.current.state).toEqual({ status: 'off' });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('says Weight is off, and shows no consent prompt, without a consent record while Weight is off', async () => {
    connectIntervals({ healthDataConsent: null });
    turnWeightOff();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'off' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('reads Weight once the athlete turns it on, without a restart', async () => {
    connectIntervals();
    turnWeightOff();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result, rerender } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    turnWeightOn();
    await rerender({});

    await waitFor(() =>
      expect(result.current.state).toMatchObject({ status: 'ready' }),
    );
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('asks for the Health Data Consent, and asks for nothing, without a consent record', async () => {
    connectIntervals({ healthDataConsent: null });

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({
      status: 'needsScope',
      prompt: 'needsConsent',
    });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the consent record resolves', async () => {
    connectIntervals({ healthDataConsent: 'loading' });

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks only to authorize again, and asks for nothing, when a consent is recorded but the stored scope lacks Wellness', async () => {
    connectIntervals({ scope: SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR });

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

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

    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);
    await refetchAndSettle(hook);

    expect(hook.result.current.state).toMatchObject({ status: 'ready' });
  });

  it('keeps the chart when a refetch fails', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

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

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('opens on the 6 weeks the Home card shows, from a year read once', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result } = await renderSettled();

    expect(result.current.range).toBe('6w');
    expect(result.current.state).toEqual({
      status: 'ready',
      measurements: [
        { date: '2026-11-20', kilograms: 73.1 },
        { date: '2026-12-03', kilograms: 72.4 },
      ],
      average: 72.8,
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
    expect(mockGetWellnessRange).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      { oldest: '2025-12-08', newest: TODAY, fields: ['id', 'weight'] },
      expect.anything(),
    );
  });

  it('slices the other ranges from the same read, with only the measured days and their average', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result } = await renderSettled();

    await act(async () => result.current.setRange('3m'));

    expect(result.current.state).toEqual({
      status: 'ready',
      measurements: [
        { date: FIRST_DAY_OF_3M, kilograms: 74.6 },
        { date: '2026-11-20', kilograms: 73.1 },
        { date: '2026-12-03', kilograms: 72.4 },
      ],
      average: 73.4,
    });

    await act(async () => result.current.setRange('1y'));

    expect(result.current.state).toMatchObject({
      status: 'ready',
      average: 74.7,
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('shows no average from a single measurement in range', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-03', weight: 72.4 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({
      status: 'ready',
      measurements: [{ date: '2026-12-03', kilograms: 72.4 }],
      average: null,
    });
  });

  it('is empty in a range without measurements, while a longer range has them', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-09-15', weight: 74.1 },
      { id: '2026-10-01', weight: 73.8 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });

    await act(async () => result.current.setRange('3m'));

    expect(result.current.state).toMatchObject({ status: 'ready' });
  });

  it.each([
    ['no rows', []],
    ['rows without Weight', [{ id: '2026-12-03', weight: null }]],
  ])('is empty when the year has %s', async (_name, rows) => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(rows);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });
  });

  it('shares one read with the Home card', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result } = await renderHookWithClient(() => ({
      card: useWeightCard().state,
      chart: useWeightChart(enterWeight).state,
    }));

    await waitFor(() => expect(result.current.chart.status).toBe('ready'));

    expect(result.current.card).toMatchObject({
      status: 'ready',
      latest: { date: '2026-12-03', kilograms: 72.4 },
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('leaves out the range selector and pull to refresh while asking to connect', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.showsChartArea).toBe(false);
  });

  it('leaves out the range selector and pull to refresh with Weight off', async () => {
    connectIntervals();
    turnWeightOff();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    expect(result.current.showsChartArea).toBe(false);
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
        mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);
      },
    ],
  ])(
    'shows the range selector and pull to refresh when the chart is %s',
    async (status, arrange) => {
      arrange();

      const { result } = await renderHookWithClient(() =>
        useWeightChart(enterWeight),
      );

      await waitFor(() => expect(result.current.state.status).toBe(status));
      expect(result.current.showsChartArea).toBe(true);
    },
  );
  it.each([
    [
      'ready',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);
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
      'loading',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockReturnValue(new Promise(() => {}));
      },
    ],
    [
      'error',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));
      },
    ],
  ])(
    'offers to enter a Weight when the chart is %s',
    async (status, arrange) => {
      arrange();

      const { result } = await renderHookWithClient(() =>
        useWeightChart(enterWeight),
      );

      await waitFor(() => expect(result.current.state.status).toBe(status));
      expect(result.current.onEnterWeight).toBe(enterWeight);
    },
  );

  it('offers to enter a Weight while the year waits for the network', async () => {
    connectIntervals();
    onlineManager.setOnline(false);
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    await settleQueries();
    expect(result.current.state).toEqual({ status: 'loading' });
    expect(result.current.onEnterWeight).toBe(enterWeight);
  });

  it.each([
    ['not connected', () => disconnectIntervals()],
    [
      'Weight is off',
      () => {
        connectIntervals();
        turnWeightOff();
      },
    ],
    [
      'there is no consent record',
      () => connectIntervals({ healthDataConsent: null }),
    ],
    [
      'the stored scope lacks Wellness',
      () =>
        connectIntervals({ scope: SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR }),
    ],
    [
      'the read is refused for its scope',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(403));
      },
    ],
  ])('offers no Weight entry when %s', async (_name, arrange) => {
    arrange();

    const { result } = await renderHookWithClient(() =>
      useWeightChart(enterWeight),
    );

    await settleQueries();
    expect(result.current.onEnterWeight).toBeNull();
  });

  it.each([
    ['the connection', () => intervalsConnectionLoading()],
    [
      'the Weight preference',
      () => {
        connectIntervals();
        preferencesLoading();
      },
    ],
    [
      'the consent record',
      () => connectIntervals({ healthDataConsent: 'loading' }),
    ],
  ])(
    'offers no Weight entry while %s loads, though the chart shows loading',
    async (_name, arrange) => {
      arrange();

      const { result } = await renderHookWithClient(() =>
        useWeightChart(enterWeight),
      );

      expect(result.current.state).toEqual({ status: 'loading' });
      expect(result.current.onEnterWeight).toBeNull();
    },
  );
});
