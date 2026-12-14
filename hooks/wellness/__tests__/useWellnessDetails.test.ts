import { connectIntervals } from '@/test-utils/intervalsConnection';

import { useWellnessDetails } from '../useWellnessDetails';
import { usePreferences } from '@/hooks/usePreferences';
import { useToday } from '@/hooks/useToday';
import { getWellnessRange } from '@/lib/intervalsApi';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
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

const mockUseToday = jest.mocked(useToday);
const mockGetWellnessRange = jest.mocked(getWellnessRange);

const TODAY = '2026-12-07';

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

function turnWellnessOn() {
  jest
    .mocked(usePreferences)
    .mockReturnValue(preferences({ loading: false, wellnessEnabled: true }));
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

  it('opens on 6 weeks of Sleep, with its latest night and average, from a year read once with only the fields the screen needs', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderSettled();

    expect(result.current.range).toBe('6w');
    expect(result.current.state).toEqual({
      status: 'ready',
      sections: [
        {
          key: 'sleep',
          days: [
            { date: '2026-10-27', value: SEVEN_AND_A_HALF_HOURS },
            { date: '2026-12-06', value: EIGHT_HOURS },
          ],
          latest: { date: '2026-12-06', value: EIGHT_HOURS },
          average: 27_900,
        },
      ],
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

  it('slices the other ranges from the same read, with only the nights that have Sleep and their average', async () => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(A_YEAR_OF_NIGHTS);

    const { result } = await renderSettled();

    await act(async () => result.current.setRange('3m'));

    expect(result.current.state).toEqual({
      status: 'ready',
      sections: [
        {
          key: 'sleep',
          days: [
            { date: '2026-09-08', value: 25_200 },
            { date: '2026-10-26', value: 21_600 },
            { date: '2026-10-27', value: SEVEN_AND_A_HALF_HOURS },
            { date: '2026-12-06', value: EIGHT_HOURS },
          ],
          latest: { date: '2026-12-06', value: EIGHT_HOURS },
          average: 25_650,
        },
      ],
    });

    await act(async () => result.current.setRange('1y'));

    expect(result.current.state).toMatchObject({
      status: 'ready',
      sections: [{ key: 'sleep', average: 26_640 }],
    });
    expect(mockGetWellnessRange).toHaveBeenCalledTimes(1);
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

    expect(result.current.state).toEqual({
      status: 'ready',
      sections: [
        {
          key: 'sleep',
          days: [{ date: '2026-12-06', value: EIGHT_HOURS }],
          latest: { date: '2026-12-06', value: EIGHT_HOURS },
          average: null,
        },
      ],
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

  it.each([
    ['no rows', []],
    [
      'rows without Sleep',
      [{ id: '2026-12-06', sleepSecs: null }, { id: '2026-12-07' }],
    ],
  ])('is empty when the year has %s', async (_name, rows) => {
    connectIntervals();
    mockGetWellnessRange.mockResolvedValue(rows);

    const { result } = await renderSettled();

    expect(result.current.state).toEqual({ status: 'empty' });
  });
});
