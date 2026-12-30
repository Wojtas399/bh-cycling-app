import { connectIntervals } from '@/test-utils/intervalsConnection';

import {
  garminWellnessRanges,
  showGarminWellness,
} from '@/test-utils/mockGarminWellness';

import {
  type WellnessDetailsState,
  useWellnessDetails,
} from '../useWellnessDetails';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import type { WellnessSectionKey } from '@/lib/wellnessDetails';
import { preferences } from '@/test-utils/preferences';
import { renderHookWithClient } from '@/test-utils/queryClient';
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

const mockGetWellnessRange = jest.mocked(getWellnessRange);

const TODAY = '2026-12-07';
const YESTERDAY = '2026-12-06';

const NIGHT_IN_INTERVALS = {
  id: YESTERDAY,
  readiness: 74,
  sleepSecs: 27_000,
  sleepScore: 82,
  hrv: 58,
  restingHR: 48,
};

function sectionOf(state: WellnessDetailsState, key: WellnessSectionKey) {
  return state.status === 'ready'
    ? state.sections.find(section => section.key === key)
    : undefined;
}

async function renderSettled() {
  const rendered = await renderHookWithClient(() => useWellnessDetails());

  await waitFor(() =>
    expect(rendered.result.current.state.status).not.toBe('loading'),
  );

  return rendered;
}

describe('useWellnessDetails with Garmin Wellness', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    jest.mocked(useToday).mockReturnValue(TODAY);
    jest.mocked(usePreferences).mockReturnValue(preferences());
    connectIntervals();
  });

  it('fills a value Intervals.icu lacks from Garmin Wellness, keeping the rest of the day from Intervals.icu', async () => {
    mockGetWellnessRange.mockResolvedValue([
      { ...NIGHT_IN_INTERVALS, restingHR: null },
    ]);
    showGarminWellness([
      {
        date: YESTERDAY,
        sleepSeconds: 25_200,
        hrvMilliseconds: 64,
        restingHeartRateBpm: 46,
      },
    ]);

    const { result } = await renderSettled();

    expect(sectionOf(result.current.state, 'restingHr')).toMatchObject({
      latest: { date: YESTERDAY, value: 46 },
    });
    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      latest: { date: YESTERDAY, value: 27_000 },
    });
    expect(sectionOf(result.current.state, 'hrv')).toMatchObject({
      latest: { date: YESTERDAY, value: 58 },
    });
  });

  it("keeps Intervals.icu's values over Garmin Wellness and says no value came from Garmin", async () => {
    mockGetWellnessRange.mockResolvedValue([NIGHT_IN_INTERVALS]);
    showGarminWellness([
      {
        date: YESTERDAY,
        sleepSeconds: 25_200,
        hrvMilliseconds: 64,
        restingHeartRateBpm: 46,
      },
    ]);

    const { result } = await renderSettled();

    expect(sectionOf(result.current.state, 'restingHr')).toMatchObject({
      latest: { date: YESTERDAY, value: 48 },
    });
    expect(result.current.showsGarminWellness).toBe(false);
  });

  it('says a value came from Garmin while one it shows does', async () => {
    mockGetWellnessRange.mockResolvedValue([
      { ...NIGHT_IN_INTERVALS, restingHR: null },
    ]);
    showGarminWellness([{ date: YESTERDAY, restingHeartRateBpm: 46 }]);

    const { result } = await renderSettled();

    expect(result.current.showsGarminWellness).toBe(true);
  });

  it('shows the sections from Garmin Wellness alone when Intervals.icu has none in the range', async () => {
    mockGetWellnessRange.mockResolvedValue([]);
    showGarminWellness([{ date: YESTERDAY, sleepSeconds: 25_200 }]);

    const { result } = await renderSettled();

    expect(result.current.state.status).toBe('ready');
    expect(sectionOf(result.current.state, 'sleep')).toMatchObject({
      latest: { date: YESTERDAY, value: 25_200 },
    });
    expect(sectionOf(result.current.state, 'readiness')).toMatchObject({
      latest: null,
    });
  });

  it('reads Garmin Wellness for the range on screen, and moves the read with it', async () => {
    mockGetWellnessRange.mockResolvedValue([NIGHT_IN_INTERVALS]);

    const { result } = await renderSettled();

    expect(garminWellnessRanges().at(-1)).toEqual({
      oldest: '2026-10-27',
      newest: TODAY,
    });

    await act(() => result.current.setRange('1y'));

    expect(garminWellnessRanges().at(-1)).toEqual({
      oldest: '2025-12-08',
      newest: TODAY,
    });
  });

  it.each([
    ['off', preferences({ wellnessEnabled: false })],
    ['still loading', preferences({ loading: true, wellnessEnabled: false })],
  ])('reads no Garmin Wellness while Wellness is %s', async (_, prefs) => {
    jest.mocked(usePreferences).mockReturnValue(prefs);
    showGarminWellness([{ date: YESTERDAY, restingHeartRateBpm: 46 }]);

    await renderHookWithClient(() => useWellnessDetails());

    expect(new Set(garminWellnessRanges())).toEqual(new Set([null]));
  });
});
