import {
  connectIntervals,
  disconnectIntervals,
} from '@/test-utils/intervalsConnection';

import {
  useGarminActivities,
  useGarminActivitiesRead,
} from '../useGarminActivities';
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
  firestore: () => ({
    doc: (path: string) => ({
      onSnapshot: (onNext: DocListener) => {
        mockDocListeners.set(path, onNext);

        return () => mockDocListeners.delete(path);
      },
    }),
    collection: (path: string) => mockQuery(path, []),
  }),
}));

const CONNECTION_DOC = 'users/user-1/integrations/garmin';
const FEATURE_SWITCH_DOC = 'config/garminConnection';
const CHRISTMAS_WEEK: CalendarRange = {
  oldest: '2026-12-21',
  newest: '2026-12-27',
};

const RIDE = {
  startDate: '2026-12-26T07:30:12Z',
  startDateLocal: '2026-12-26T08:30:12',
  sport: 'GravelRide',
  name: 'Kampinos gravel',
  deviceName: 'Garmin Edge 540',
  movingTimeSeconds: 5400,
  distanceMeters: 48_200,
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

async function emitGarminActivities(docs: Record<string, DocData>) {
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

describe('useGarminActivities', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockDocListeners.clear();
    mockQueries.length = 0;
    mockQueryListeners.length = 0;
    mockCurrentUser = { uid: 'user-1' };
    setHealthDataConsentWithdrawn(false);
    connectIntervals();
  });

  it("reads the connected athlete's Garmin Activities starting from the day before the range to the day after it", async () => {
    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminActivities({ '25085818414': RIDE });

    expect(activeQueries()).toEqual([
      {
        path: 'users/user-1/garminActivities',
        filters: [
          ['startDateLocal', '>=', '2026-12-20'],
          ['startDateLocal', '<', '2026-12-29'],
        ],
        stopped: false,
      },
    ]);
    expect(result.current).toEqual([
      {
        id: '25085818414',
        startDateLocal: '2026-12-26T08:30:12',
        sport: 'GravelRide',
        name: 'Kampinos gravel',
        deviceName: 'Garmin Edge 540',
        movingTimeSeconds: 5400,
        distanceMeters: 48_200,
      },
    ]);
  });

  it('keeps every metric the contract defines and ignores fields it does not know', async () => {
    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminActivities({
      '1': {
        ...RIDE,
        elapsedTimeSeconds: 6000,
        elevationGainMeters: 310,
        averagePowerWatts: 182,
        maxPowerWatts: 640,
        averageHeartRateBpm: 141,
        maxHeartRateBpm: 176,
        averageCadenceRpm: 84,
        streamsPath: 'users/user-1/garminActivities/1/streams.json',
        lapCount: 3,
      },
    });

    expect(result.current).toEqual([
      {
        id: '1',
        startDateLocal: '2026-12-26T08:30:12',
        sport: 'GravelRide',
        name: 'Kampinos gravel',
        deviceName: 'Garmin Edge 540',
        elapsedTimeSeconds: 6000,
        movingTimeSeconds: 5400,
        distanceMeters: 48_200,
        elevationGainMeters: 310,
        averagePowerWatts: 182,
        averageHeartRateBpm: 141,
        maxHeartRateBpm: 176,
        averageCadenceRpm: 84,
      },
    ]);
  });

  it('keeps the path of the Route file, so Activity Details can download it', async () => {
    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminActivities({
      '1': {
        ...RIDE,
        routePath: 'users/user-1/garminActivities/1/route.json',
      },
    });

    expect(result.current).toEqual([
      expect.objectContaining({
        id: '1',
        routePath: 'users/user-1/garminActivities/1/route.json',
      }),
    ]);
  });

  it.each([
    ['no name', { ...RIDE, name: undefined }],
    ['a Route path that is not text', { ...RIDE, routePath: 42 }],
    ['no sport', { ...RIDE, sport: undefined }],
    ['a start with no time', { ...RIDE, startDateLocal: '2026-12-26' }],
    ['a metric that is not a number', { ...RIDE, distanceMeters: '48 km' }],
  ])('leaves out a malformed Garmin Activity: %s', async (_, data) => {
    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminActivities({ bad: data, '2': RIDE });

    expect(result.current.map(({ id }) => id)).toEqual(['2']);
  });

  it('has none, rather than waiting for ever, when the read fails', async () => {
    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    await connectGarmin();
    await emitGarminActivities({ '1': RIDE });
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
          useGarminActivities(CHRISTMAS_WEEK),
        );

        await connectGarmin();

        expect(mockQueries).toEqual([]);
        expect(result.current).toEqual([]);
      },
    );

    it('stops reading and drops the Garmin Activities the moment the athlete withdraws it', async () => {
      const { result } = await renderHook(() =>
        useGarminActivities(CHRISTMAS_WEEK),
      );

      await connectGarmin();
      await emitGarminActivities({ '1': RIDE });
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
        useGarminActivities(CHRISTMAS_WEEK),
      );

      await emitConnection(connection);

      expect(mockQueries).toEqual([]);
      expect(result.current).toEqual([]);
    });

    it('reads nothing while the connection document loads', async () => {
      await renderHook(() => useGarminActivities(CHRISTMAS_WEEK));

      expect(mockQueries).toEqual([]);
    });

    it('stops reading when the connection ends mid-session', async () => {
      const { result } = await renderHook(() =>
        useGarminActivities(CHRISTMAS_WEEK),
      );

      await connectGarmin();
      await emitGarminActivities({ '1': RIDE });
      await emitConnection(undefined);

      expect(activeQueries()).toEqual([]);
      expect(result.current).toEqual([]);
    });

    it('keeps showing a connected athlete their Garmin Activities while the feature switch is off', async () => {
      const { result } = await renderHook(() =>
        useGarminActivities(CHRISTMAS_WEEK),
      );

      await act(() => {
        mockDocListeners.get(FEATURE_SWITCH_DOC)?.({
          data: () => ({ enabled: false }),
        });
      });
      await connectGarmin();
      await emitGarminActivities({ '1': RIDE });

      expect(result.current).toHaveLength(1);
    });
  });

  it('reads nothing without a range', async () => {
    const { result } = await renderHook(() => useGarminActivities(null));

    await connectGarmin();

    expect(mockQueries).toEqual([]);
    expect(result.current).toEqual([]);
  });

  it('reads nothing when signed out', async () => {
    mockCurrentUser = null;
    disconnectIntervals();

    const { result } = await renderHook(() =>
      useGarminActivities(CHRISTMAS_WEEK),
    );

    expect(mockQueries).toEqual([]);
    expect(result.current).toEqual([]);
  });

  it('moves the read with the range, stopping the old one', async () => {
    const { rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminActivities(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await rerender({ range: { oldest: '2026-12-28', newest: '2027-01-03' } });

    expect(activeQueries()).toEqual([
      expect.objectContaining({
        filters: [
          ['startDateLocal', '>=', '2026-12-27'],
          ['startDateLocal', '<', '2027-01-05'],
        ],
      }),
    ]);
  });

  it('keeps one read for the same range, however often it re-renders', async () => {
    const { rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminActivities(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await rerender({ range: { ...CHRISTMAS_WEEK } });
    await rerender({ range: { ...CHRISTMAS_WEEK } });

    expect(mockQueries).toHaveLength(1);
  });

  it('keeps the same list between snapshots, so a select built on it stays put', async () => {
    const { result, rerender } = await renderHook(
      ({ range }: { range: CalendarRange }) => useGarminActivities(range),
      { initialProps: { range: CHRISTMAS_WEEK } },
    );

    await connectGarmin();
    await emitGarminActivities({ '1': RIDE });

    const first = result.current;

    await rerender({ range: { ...CHRISTMAS_WEEK } });

    expect(result.current).toBe(first);
  });

  describe('settled', () => {
    function renderRead(range: CalendarRange | null = CHRISTMAS_WEEK) {
      return renderHook(() => useGarminActivitiesRead(range));
    }

    it('is not settled until the first Garmin Activities arrive', async () => {
      const { result } = await renderRead();

      expect(result.current.settled).toBe(false);

      await connectGarmin();

      expect(result.current.settled).toBe(false);

      await emitGarminActivities({ '1': RIDE });

      expect(result.current).toEqual({
        settled: true,
        activities: [expect.objectContaining({ id: '1' })],
      });
    });

    it('is not settled while the consent record loads', async () => {
      connectIntervals({ healthDataConsent: 'loading' });

      const { result } = await renderRead();

      await connectGarmin();

      expect(result.current.settled).toBe(false);
    });

    it.each([
      ['no Garmin Connection', undefined],
      ['a connection ended in Garmin Connect', { state: 'endedInGarmin' }],
    ])('is settled with none at once for %s', async (_, connection) => {
      const { result } = await renderRead();

      await emitConnection(connection);

      expect(result.current).toEqual({ settled: true, activities: [] });
    });

    it('is settled with none at once without Health Data Consent', async () => {
      connectIntervals({ healthDataConsent: null });

      const { result } = await renderRead();

      await connectGarmin();

      expect(result.current).toEqual({ settled: true, activities: [] });
    });

    it('is settled when the read fails', async () => {
      const { result } = await renderRead();

      await connectGarmin();
      await act(() => {
        mockQueryListeners.at(-1)?.(null);
      });

      expect(result.current).toEqual({ settled: true, activities: [] });
    });

    it('is settled with none without a range', async () => {
      const { result } = await renderRead(null);

      await connectGarmin();

      expect(result.current).toEqual({ settled: true, activities: [] });
    });
  });
});
