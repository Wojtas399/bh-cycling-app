import { connectIntervals } from '@/test-utils/intervalsConnection';

import { useWeightCard } from '../useWeightCard';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { waitFor } from '@testing-library/react-native';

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

function mockWeightPreference(loading: boolean, weightEnabled: boolean) {
  jest
    .mocked(usePreferences)
    .mockReturnValue({ loading, weightEnabled, setWeightEnabled: jest.fn() });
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
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
    expect(mockGetWellnessRange).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      { oldest: '2025-12-08', newest: TODAY, fields: ['id', 'weight'] },
      expect.anything(),
    );
  });
});
