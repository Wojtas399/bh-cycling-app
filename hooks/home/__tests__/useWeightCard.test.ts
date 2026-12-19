import {
  connectIntervals,
  disconnectIntervals,
  intervalsConnectionLoading,
} from '@/test-utils/intervalsConnection';

import { useWeightCard } from '../useWeightCard';
import { useIntervalsRefresh } from '@/hooks/useIntervalsRefresh';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { handleIntervalsAuthError } from '@/lib/handleIntervalsAuthError';
import { IntervalsApiError, getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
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

const SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR = 'ACTIVITY:READ,CALENDAR:READ';

const NEEDS_REAUTHORIZATION = {
  status: 'needsScope',
  prompt: 'needsReauthorization',
};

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

async function renderSettled() {
  const rendered = await renderHookWithClient(() => useWeightCard());

  await waitFor(() =>
    expect(rendered.result.current.state.status).not.toBe('loading'),
  );

  return rendered;
}

describe('useWeightCard', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockUseToday.mockReturnValue(TODAY);
    turnWeightOn();
  });

  it('shows no card, and asks for nothing, when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'hidden' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('shows no card, and asks for nothing, once the token is known to be bad', async () => {
    connectIntervals();
    setNeedsReconnect(true);

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'hidden' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('shows no card, and asks for nothing, with Weight off', async () => {
    connectIntervals();
    turnWeightOff();

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'hidden' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('shows no card, and asks for nothing, while the Weight preference loads', async () => {
    connectIntervals();
    preferencesLoading();

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'hidden' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the connection itself resolves', async () => {
    intervalsConnectionLoading();

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading while the year is on its way', async () => {
    connectIntervals();
    mockGetWellnessRange.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'loading' });
  });

  it('asks for the Health Data Consent, and asks for nothing, without a consent record', async () => {
    connectIntervals({ healthDataConsent: null });

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({
      status: 'needsScope',
      prompt: 'needsConsent',
    });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('is loading and asks for nothing while the consent record resolves', async () => {
    connectIntervals({ healthDataConsent: 'loading' });

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'loading' });
    expect(mockGetWellnessRange).not.toHaveBeenCalled();
  });

  it('asks only to authorize again, and asks for nothing, when a consent is recorded but the stored scope lacks Wellness', async () => {
    connectIntervals({ scope: SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR });

    const { result } = await renderHookWithClient(() => useWeightCard());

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

  it('shows no card, and no consent prompt, without a consent record while Weight is off', async () => {
    connectIntervals({ healthDataConsent: null });
    turnWeightOff();

    const { result } = await renderHookWithClient(() => useWeightCard());

    expect(result.current.state).toEqual({ status: 'hidden' });
  });

  it('shows no card when the read fails for any other reason', async () => {
    connectIntervals();
    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'hidden' });
  });

  it('says there are no measurements when the last year has none', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-11-20', weight: null },
      { id: '2026-12-03' },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });
  });

  it('says there are no measurements when nothing came back for the last year', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });
  });

  it('shows the latest Weight from a read of only the dates and Weight over the last year', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-11-20', weight: 73.1 },
      { id: '2026-11-21' },
      { id: '2026-11-27', weight: null },
      { id: '2026-12-03', weight: 72.4 },
    ]);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({
      status: 'ready',
      latest: { date: '2026-12-03', kilograms: 72.4 },
      trend: {
        points: [
          { at: 24 / 41, value: 73.1 },
          { at: 37 / 41, value: 72.4 },
        ],
        average: 72.8,
      },
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
    expect(mockGetWellnessRange).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      { oldest: '2025-12-08', newest: TODAY, fields: ['id', 'weight'] },
      expect.anything(),
    );
  });

  it('reads Weight once the athlete turns it on, without a restart', async () => {
    connectIntervals();
    turnWeightOff();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-07', weight: 71.9 },
    ]);

    const { result, rerender } = await renderHookWithClient(() =>
      useWeightCard(),
    );

    turnWeightOn();
    await rerender({});

    await waitFor(() =>
      expect(result.current.state).toEqual({
        status: 'ready',
        latest: { date: '2026-12-07', kilograms: 71.9 },
        trend: null,
      }),
    );
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
  });

  it('reads the last year again on a screen refresh, and keeps the shown Weight when that fails', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-03', weight: 72.4 },
    ]);

    const hook = await renderHookWithClient(() => ({
      state: useWeightCard().state,
      refreshScreen: useIntervalsRefresh().refresh,
    }));

    await waitFor(() => expect(hook.result.current.state.status).toBe('ready'));

    mockGetWellnessRange.mockResolvedValue([
      { id: '2026-12-03', weight: 72.4 },
      { id: '2026-12-07', weight: 71.9 },
    ]);
    await act(() => hook.result.current.refreshScreen());
    await settleQueries();

    expect(hook.result.current.state).toEqual({
      status: 'ready',
      latest: { date: '2026-12-07', kilograms: 71.9 },
      trend: {
        points: [
          { at: 37 / 41, value: 72.4 },
          { at: 1, value: 71.9 },
        ],
        average: 72.2,
      },
    });

    mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));
    await act(() => hook.result.current.refreshScreen());
    await settleQueries();

    expect(mockGetWellnessRange).toHaveBeenCalledTimes(3);
    expect(hook.result.current.state).toEqual({
      status: 'ready',
      latest: { date: '2026-12-07', kilograms: 71.9 },
      trend: {
        points: [
          { at: 37 / 41, value: 72.4 },
          { at: 1, value: 71.9 },
        ],
        average: 72.2,
      },
    });
  });

  it.each([
    [
      'ready',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockResolvedValue([
          { id: '2026-12-03', weight: 72.4 },
        ]);
      },
    ],
    [
      'empty',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockResolvedValue([]);
      },
    ],
  ])(
    'offers to enter a Weight when the card is %s',
    async (status, arrange) => {
      arrange();

      const { result } = await renderHookWithClient(() => useWeightCard());

      await waitFor(() => expect(result.current.state.status).toBe(status));
      expect(result.current.canEnterWeight).toBe(true);
    },
  );

  it.each([
    [
      'while the year is on its way',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockReturnValue(new Promise(() => {}));
      },
    ],
    [
      'while the connection itself resolves',
      () => intervalsConnectionLoading(),
    ],
    [
      'while the consent record resolves',
      () => connectIntervals({ healthDataConsent: 'loading' }),
    ],
    ['when not connected', () => disconnectIntervals()],
    [
      'once the token is known to be bad',
      () => {
        connectIntervals();
        setNeedsReconnect(true);
      },
    ],
    [
      'with Weight off',
      () => {
        connectIntervals();
        turnWeightOff();
      },
    ],
    [
      'while the Weight preference loads',
      () => {
        connectIntervals();
        preferencesLoading();
      },
    ],
    [
      'without a consent record',
      () => connectIntervals({ healthDataConsent: null }),
    ],
    [
      'when the stored scope lacks Wellness',
      () =>
        connectIntervals({ scope: SCOPE_FROM_BEFORE_WELLNESS_WAS_ASKED_FOR }),
    ],
    [
      'when the read is refused for its scope',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(403));
      },
    ],
    [
      'when the read fails for any other reason',
      () => {
        connectIntervals();
        mockGetWellnessRange.mockRejectedValue(new IntervalsApiError(500));
      },
    ],
  ])('offers no Weight entry %s', async (_name, arrange) => {
    arrange();

    const { result } = await renderHookWithClient(() => useWeightCard());

    await settleQueries();
    expect(result.current.canEnterWeight).toBe(false);
  });
});
