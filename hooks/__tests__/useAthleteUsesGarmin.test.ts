import {
  connectIntervals,
  disconnectIntervals,
} from '@/test-utils/intervalsConnection';

import { useAthleteUsesGarmin } from '../useAthleteUsesGarmin';
import { useToday } from '@/hooks/useToday';
import {
  type IntervalsActivity,
  IntervalsApiError,
  getActivities,
} from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { readIntervalsBody } from '@/test-utils/intervalsJson';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { waitFor } from '@testing-library/react-native';

jest.mock('@/hooks/useToday', () => ({
  useToday: jest.fn(),
}));

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getActivities: jest.fn(),
}));

const mockGetActivities = jest.mocked(getActivities);

const TODAY = '2026-11-02';
const FIRST_OF_THE_LAST_365_DAYS = '2025-11-03';

function projectedActivity(
  fields: Pick<IntervalsActivity, 'id' | 'source' | 'device_name'>,
): IntervalsActivity {
  return readIntervalsBody<IntervalsActivity>(fields);
}

describe('useAthleteUsesGarmin', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    jest.mocked(useToday).mockReturnValue(TODAY);
  });

  it("says the athlete uses Garmin from a light read of the last 365 days' Activities", async () => {
    connectIntervals();
    mockGetActivities.mockResolvedValue([
      projectedActivity({ id: 'i1', source: 'STRAVA' }),
      projectedActivity({
        id: 'i2',
        source: 'UPLOAD',
        device_name: 'Garmin Edge 540',
      }),
    ]);

    const { result } = await renderHookWithClient(() => useAthleteUsesGarmin());

    await waitFor(() => expect(result.current.usesGarmin).toBe(true));
    expect(mockGetActivities).toHaveBeenCalledTimes(1);
    expect(mockGetActivities).toHaveBeenCalledWith(
      'token-1',
      'athlete-1',
      {
        oldest: FIRST_OF_THE_LAST_365_DAYS,
        newest: TODAY,
        fields: ['id', 'source', 'device_name'],
      },
      expect.anything(),
    );
  });

  it('says the athlete does not use Garmin when no Activity in the last 365 days comes from a Garmin', async () => {
    connectIntervals();
    mockGetActivities.mockResolvedValue([
      projectedActivity({
        id: 'i1',
        source: 'UPLOAD',
        device_name: 'Wahoo ELEMNT BOLT',
      }),
    ]);

    const { result } = await renderHookWithClient(() => useAthleteUsesGarmin());

    await settleQueries();

    expect(mockGetActivities).toHaveBeenCalledTimes(1);
    expect(result.current.usesGarmin).toBe(false);
  });

  it('hides the Garmin lines while the Activities are on their way', async () => {
    connectIntervals();
    mockGetActivities.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() => useAthleteUsesGarmin());

    expect(result.current.usesGarmin).toBe(false);
  });

  it('hides the Garmin lines when the Activities fail to arrive', async () => {
    connectIntervals();
    mockGetActivities.mockRejectedValue(new IntervalsApiError(500));

    const { result } = await renderHookWithClient(() => useAthleteUsesGarmin());

    await settleQueries();

    expect(mockGetActivities).toHaveBeenCalledTimes(1);
    expect(result.current.usesGarmin).toBe(false);
  });

  it('hides the Garmin lines and asks for nothing when not connected', async () => {
    disconnectIntervals();

    const { result } = await renderHookWithClient(() => useAthleteUsesGarmin());

    expect(result.current.usesGarmin).toBe(false);
    expect(mockGetActivities).not.toHaveBeenCalled();
  });
});
