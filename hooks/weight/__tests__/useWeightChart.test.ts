import { connectIntervals } from '@/test-utils/intervalsConnection';

import { useWeightChart } from '../useWeightChart';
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

const FIRST_DAY_OF_3M = '2026-09-08';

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
    .mockReturnValue({ loading, weightEnabled, setWeightEnabled: jest.fn() });
}

function turnWeightOn() {
  mockWeightPreference(false, true);
}

async function renderSettled() {
  const rendered = await renderHookWithClient(() => useWeightChart());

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

  it('opens on 3 months of the year read once, with only the measured days and the change across them', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_WEEKLY_WEIGH_INS);

    const { result } = await renderSettled();

    expect(result.current.range).toBe('3m');
    expect(result.current.state).toEqual({
      status: 'ready',
      measurements: [
        { date: FIRST_DAY_OF_3M, kilograms: 74.6 },
        { date: '2026-11-20', kilograms: 73.1 },
        { date: '2026-12-03', kilograms: 72.4 },
      ],
      change: -2.2,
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
