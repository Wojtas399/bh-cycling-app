import { connectIntervals } from '@/test-utils/intervalsConnection';

import { useWeightCard } from '../useWeightCard';
import { useToday } from '@/hooks/useToday';
import { getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { turnWeightOn } from '@/test-utils/preferences';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { waitFor } from '@testing-library/react-native';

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
