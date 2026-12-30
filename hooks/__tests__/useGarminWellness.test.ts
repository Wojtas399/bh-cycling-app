import {
  connectIntervals,
  disconnectIntervals,
} from '@/test-utils/intervalsConnection';

import { useGarminWellness } from '../useGarminWellness';
import type { CalendarRange } from '@/lib/calendarItems';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import { FirestoreTimestamp } from '@/test-utils/firestore';
import { act, renderHook } from '@testing-library/react-native';

type DocData = Record<string, unknown> | undefined;
type DocListener = (snapshot: { data: () => DocData } | null) => void;
type QueryListener = (
  snapshot: { docs: { id: string; data: () => DocData }[] } | null,
) => void;
type Filter = [field: string, op: string, value: string];

interface FakeQuery {
  where: (field: string, op: string, value: string) => FakeQuery;
  onSnapshot: (onNext: QueryListener) => () => void;
}

const mockDocListeners = new Map<string, DocListener>();
const mockQueries: { path: string; filters: Filter[]; stopped: boolean }[] = [];
const mockQueryListeners: QueryListener[] = [];
let mockCurrentUser: { uid: string } | null = { uid: 'user-1' };

function mockQuery(path: string, filters: Filter[]): FakeQuery {
  return {
    where: (field, op, value) =>
      mockQuery(path, [...filters, [field, op, value]]),
    onSnapshot: onNext => {
      const query = { path, filters, stopped: false };

      mockQueries.push(query);
      mockQueryListeners.push(onNext);

      return () => {
        query.stopped = true;
      };
    },
  };
}

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
  firestore: Object.assign(
    () => ({
      doc: (path: string) => ({
        onSnapshot: (onNext: DocListener) => {
          mockDocListeners.set(path, onNext);

          return () => mockDocListeners.delete(path);
        },
      }),
      collection: (path: string) => mockQuery(path, []),
    }),
    { FieldPath: { documentId: () => '__name__' } },
  ),
}));

const CONNECTION_DOC = 'users/user-1/integrations/garmin';
const FEATURE_SWITCH_DOC = 'config/garminConnection';
const CHRISTMAS_WEEK: CalendarRange = {
  oldest: '2026-12-21',
  newest: '2026-12-27',
};

const NIGHT = {
  sleepSeconds: 26_400,
  hrvMilliseconds: 61,
  restingHeartRateBpm: 47,
};

async function emitConnection(data: DocData) {
  await act(() => {
    mockDocListeners.get(CONNECTION_DOC)?.({ data: () => data });
  });
}

async function connectGarmin() {
  await emitConnection({
    state: 'connected',
    connectedAt: FirestoreTimestamp.fromDate(new Date(2026, 11, 1)),
  });
}

async function emitGarminWellness(docs: Record<string, DocData>) {
  const onNext = mockQueryListeners.at(-1);

  await act(() => {
    onNext?.({
      docs: Object.entries(docs).map(([id, data]) => ({
        id,
        data: () => data,
      })),
    });
  });
}

function activeQueries() {
  return mockQueries.filter(({ stopped }) => !stopped);
}

describe('useGarminWellness', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDocListeners.clear();
    mockQueries.length = 0;
    mockQueryListeners.length = 0;
    mockCurrentUser = { uid: 'user-1' };
    setHealthDataConsentWithdrawn(false);
    connectIntervals();
  });

  it("reads the connected athlete's Garmin Wellness for the days of the range, by date", async () => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-26': NIGHT });

    expect(activeQueries()).toEqual([
      {
        path: 'users/user-1/garminWellness',
        filters: [
          ['__name__', '>=', '2026-12-21'],
          ['__name__', '<=', '2026-12-27'],
        ],
        stopped: false,
      },
    ]);
    expect(result.current).toEqual([
      {
        date: '2026-12-26',
        sleepSeconds: 26_400,
        hrvMilliseconds: 61,
        restingHeartRateBpm: 47,
      },
    ]);
  });

  it('keeps the values a day has, ignores fields it does not know and never uses Garmin weight', async () => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({
      '2026-12-25': { restingHeartRateBpm: 49, weightKilograms: 71.3 },
    });

    expect(result.current).toEqual([
      { date: '2026-12-25', restingHeartRateBpm: 49 },
    ]);
  });

  it.each([
    ['a value that is not a number', { ...NIGHT, sleepSeconds: '7h' }],
    ['a value that is not finite', { ...NIGHT, hrvMilliseconds: Infinity }],
  ])('leaves out a malformed day: %s', async (_, data) => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-25': data, '2026-12-26': NIGHT });

    expect(result.current.map(({ date }) => date)).toEqual(['2026-12-26']);
  });

  it('leaves out a day whose document id is not a date', async () => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-2': NIGHT, '2026-12-26': NIGHT });

    expect(result.current.map(({ date }) => date)).toEqual(['2026-12-26']);
  });

  it('has none, rather than waiting for ever, when the read fails', async () => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-26': NIGHT });
    await act(() => {
      mockQueryListeners.at(-1)?.(null);
    });

    expect(result.current).toEqual([]);
  });

  describe('Health Data Consent', () => {
    it.each([
      ['no Health Data Consent', null],
      ['an outdated Health Data Consent', { consentVersion: 1 }],
      ['a consent record still loading', 'loading' as const],
    ])(
      'reads nothing with %s, though Garmin is connected',
      async (_, healthDataConsent) => {
        connectIntervals({ healthDataConsent });

        const { result } = await renderHook(() =>
          useGarminWellness(CHRISTMAS_WEEK),
        );

        await connectGarmin();

        expect(mockQueries).toEqual([]);
        expect(result.current).toEqual([]);
      },
    );

    it('stops reading and drops Garmin Wellness the moment the athlete withdraws it', async () => {
      const { result } = await renderHook(() =>
        useGarminWellness(CHRISTMAS_WEEK),
      );

      await connectGarmin();
      await emitGarminWellness({ '2026-12-26': NIGHT });
      await act(() => {
        setHealthDataConsentWithdrawn(true);
      });

      expect(activeQueries()).toEqual([]);
      expect(result.current).toEqual([]);
    });
  });

  describe('the Garmin Connection', () => {
    it.each([
      ['never connected', undefined],
      ['ended in Garmin Connect', { state: 'endedInGarmin' }],
    ])('reads nothing for an athlete %s', async (_, connection) => {
      const { result } = await renderHook(() =>
        useGarminWellness(CHRISTMAS_WEEK),
      );

      await emitConnection(connection);

      expect(mockQueries).toEqual([]);
      expect(result.current).toEqual([]);
    });

    it('reads nothing while the connection document loads', async () => {
      await renderHook(() => useGarminWellness(CHRISTMAS_WEEK));

      expect(mockQueries).toEqual([]);
    });

    it('stops reading when the connection ends mid-session', async () => {
      const { result } = await renderHook(() =>
        useGarminWellness(CHRISTMAS_WEEK),
      );

      await connectGarmin();
      await emitGarminWellness({ '2026-12-26': NIGHT });
      await emitConnection(undefined);

      expect(activeQueries()).toEqual([]);
      expect(result.current).toEqual([]);
    });

    it('keeps showing a connected athlete their Garmin Wellness while the feature switch is off', async () => {
      const { result } = await renderHook(() =>
        useGarminWellness(CHRISTMAS_WEEK),
      );

      await act(() => {
        mockDocListeners.get(FEATURE_SWITCH_DOC)?.({
          data: () => ({ enabled: false }),
        });
      });
      await connectGarmin();
      await emitGarminWellness({ '2026-12-26': NIGHT });

      expect(result.current).toHaveLength(1);
    });
  });

  it('reads nothing without a range', async () => {
    const { result } = await renderHook(() => useGarminWellness(null));

    await connectGarmin();

    expect(mockQueries).toEqual([]);
    expect(result.current).toEqual([]);
  });

  it('reads nothing when signed out', async () => {
    mockCurrentUser = null;
    disconnectIntervals();

    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    expect(mockQueries).toEqual([]);
    expect(result.current).toEqual([]);
  });

  it('moves the read with the range, stopping the old one', async () => {
    const { rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminWellness(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await rerender({ range: { oldest: '2026-12-28', newest: '2027-01-03' } });

    expect(activeQueries()).toEqual([
      expect.objectContaining({
        filters: [
          ['__name__', '>=', '2026-12-28'],
          ['__name__', '<=', '2027-01-03'],
        ],
      }),
    ]);
  });

  it('keeps the days it has while the read for a new range is on its way', async () => {
    const { result, rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminWellness(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-26': NIGHT });
    await rerender({ range: { oldest: '2026-12-01', newest: '2026-12-27' } });

    expect(result.current).toEqual([{ date: '2026-12-26', ...NIGHT }]);

    await emitGarminWellness({ '2026-12-02': NIGHT });

    expect(result.current).toEqual([{ date: '2026-12-02', ...NIGHT }]);
  });

  it('drops the days at once when the Garmin Connection ends', async () => {
    const { result } = await renderHook(() =>
      useGarminWellness(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-26': NIGHT });
    await emitConnection(undefined);

    expect(result.current).toEqual([]);

    await connectGarmin();

    expect(result.current).toEqual([]);
  });

  it('keeps one read and the same list for the same range, however often it re-renders', async () => {
    const { result, rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminWellness(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await emitGarminWellness({ '2026-12-26': NIGHT });

    const first = result.current;

    await rerender({ range: { ...CHRISTMAS_WEEK } });
    await rerender({ range: { ...CHRISTMAS_WEEK } });

    expect(mockQueries).toHaveLength(1);
    expect(result.current).toBe(first);
  });
});
