import {
  connectIntervals,
  disconnectIntervals,
} from '@/test-utils/intervalsConnection';

import {
  CACHE_DIRECTORY,
  filesIn,
  mockFiles,
} from '@/test-utils/mockFileSystem';

import { useActivityRoute } from '../useActivityRoute';
import { useGarminConnection } from '@/hooks/useGarminConnection';
import type { GarminConnection } from '@/lib/garminConnection';
import { removeGarminQueries } from '@/lib/garminQueries';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import { IntervalsApiError, getActivityMap } from '@/lib/intervalsApi';
import type { IntervalsActivityMap } from '@/lib/intervalsApi';
import { intervalsKeys, removeIntervalsQueries } from '@/lib/intervalsQueries';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { restoreDefaultFocus } from '@/test-utils/focus';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { focusManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react-native';

jest.mock('@/lib/intervalsApi', () => ({
  ...jest.requireActual('@/lib/intervalsApi'),
  getActivityMap: jest.fn(),
}));

const mockGetActivityMap = jest.mocked(getActivityMap);

const mockWriteToFile = jest.fn<Promise<void>, [string, string]>();
const mockCancelDownload = jest.fn<Promise<boolean>, []>();
const mockGetDownloadURL = jest.fn();
const mockUnhandledPromiseMadeByThen = jest.fn();

function mockDownloadTask(begin: () => Promise<void>) {
  let started: Promise<void> | undefined;
  const start = () => (started ??= begin());

  return {
    cancel: mockCancelDownload,
    get then() {
      const task = start();

      mockUnhandledPromiseMadeByThen();

      return task.then.bind(task);
    },
    get catch() {
      const task = start();

      return task.catch.bind(task);
    },
  };
}

const mockStorageRef = jest.fn((path: string) => ({
  writeToFile: (localUri: string) =>
    mockDownloadTask(() => mockWriteToFile(path, localUri)),
  getDownloadURL: mockGetDownloadURL,
}));

let mockUuids = 0;

jest.mock('expo-crypto', () => ({
  randomUUID: () =>
    `00000000-0000-4000-8000-${String(++mockUuids).padStart(12, '0')}`,
}));

let mockCurrentUser: { uid: string } | null = { uid: 'user-1' };

jest.mock('@/hooks/useGarminConnection', () => ({
  useGarminConnection: jest.fn(() => ({ status: 'notConnected' })),
}));

const GARMIN_CONNECTED: GarminConnection = {
  status: 'connected',
  connectedOn: '2026-12-01',
  partialPermissions: false,
};

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
  storage: () => ({ ref: mockStorageRef }),
}));

const ACTIVITY_ID = 'i42';
const ROUTE_KEY = ['intervals', 'athlete-1', 'route', ACTIVITY_ID];

const GPS_MAP: IntervalsActivityMap = {
  latlngs: [[52.2, 21.0], null, [52.201, 21.002]],
  bounds: [
    [52.2, 21.0],
    [52.201, 21.002],
  ],
};

function renderRoute(activityId: string | null = ACTIVITY_ID) {
  return renderHookWithClient(() =>
    useActivityRoute(activityId === null ? null : { activityId }),
  );
}

describe('useActivityRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockGetActivityMap.mockResolvedValue(GPS_MAP);
  });

  it('makes no request without an Activity id', async () => {
    connectIntervals();

    const { result } = await renderRoute(null);

    expect(result.current.query.isPending).toBe(true);
    expect(mockGetActivityMap).not.toHaveBeenCalled();
  });

  it('makes no request without credentials', async () => {
    disconnectIntervals();

    const { result } = await renderRoute();

    expect(result.current.query.isPending).toBe(true);
    expect(mockGetActivityMap).not.toHaveBeenCalled();
  });

  it("resolves to the Activity's Route", async () => {
    connectIntervals();

    const { result } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data).toEqual({
      points: [
        [52.2, 21.0],
        [52.201, 21.002],
      ],
      bounds: [
        [52.2, 21.0],
        [52.201, 21.002],
      ],
    });
    expect(mockGetActivityMap).toHaveBeenCalledWith(
      'token-1',
      ACTIVITY_ID,
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
  });

  it('resolves to null, not an error, when intervals.icu has no track (404)', async () => {
    connectIntervals();
    mockGetActivityMap.mockRejectedValue(new IntervalsApiError(404));

    const { result } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data).toBeNull();
  });

  it('resolves to null when the track has fewer than 2 usable points', async () => {
    connectIntervals();
    mockGetActivityMap.mockResolvedValue({ latlngs: [[52.2, 21.0], null] });

    const { result } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data).toBeNull();
  });

  it('is an error for any other failure', async () => {
    connectIntervals();
    mockGetActivityMap.mockRejectedValue(new IntervalsApiError(500));

    const { result } = await renderRoute();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(result.current.query.error).toMatchObject({ status: 500 });
  });

  it('never refetches a loaded Route on its own, even on foreground', async () => {
    connectIntervals();

    const { result, rerender } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));

    await act(async () => {
      focusManager.setFocused(false);
      focusManager.setFocused(true);
    });
    await rerender({});

    expect(mockGetActivityMap).toHaveBeenCalledTimes(1);
    restoreDefaultFocus();
  });

  it('refetches only the Route on refetch', async () => {
    connectIntervals();

    const { result, client } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    const otherKey = intervalsKeys.workout('athlete-1', 7, true);

    client.setQueryData(otherKey, {});
    const before = client.getQueryState(otherKey)?.dataUpdatedAt;

    await act(() => result.current.refetch());

    expect(mockGetActivityMap).toHaveBeenCalledTimes(2);
    expect(client.getQueryState(otherKey)?.dataUpdatedAt).toBe(before);
  });

  it('is cleared when Intervals.icu is disconnected', async () => {
    connectIntervals();

    const { result, client, rerender } = await renderRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(client.getQueryData(ROUTE_KEY)).toBeDefined();

    disconnectIntervals();
    await act(() => removeIntervalsQueries(client));
    await rerender({});

    expect(client.getQueryData(ROUTE_KEY)).toBeUndefined();
    expect(result.current.query.data).toBeUndefined();
  });
});

describe('useActivityRoute for an Activity matched to a Garmin Activity', () => {
  const ROUTE_PATH = 'users/user-1/garminActivities/25085818414/route.json';
  const ROUTE_FILE = {
    latlngs: [[52.2297, 21.0122], null, [52.2301, 21.0131]],
    bounds: [
      [52.2297, 21.0122],
      [52.2301, 21.0131],
    ],
  };
  const originalFetch = global.fetch;
  const mockFetch = jest.fn<Promise<Response>, Parameters<typeof fetch>>();

  function serveFile(body: string) {
    mockWriteToFile.mockImplementation(async (_path, localUri) => {
      mockFiles.set(localUri, body);
    });
  }

  function downloadedTo(): string[] {
    return mockWriteToFile.mock.calls.map(([, localUri]) => localUri);
  }

  function renderGarminRoute(garminRoutePath = ROUTE_PATH) {
    return renderHookWithClient(() =>
      useActivityRoute({ activityId: 'i90001', garminRoutePath }),
    );
  }

  function garminQueries(
    client: Awaited<ReturnType<typeof renderGarminRoute>>['client'],
  ) {
    return client.getQueryCache().findAll({ queryKey: ['garmin'] });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    setHealthDataConsentWithdrawn(false);
    mockCurrentUser = { uid: 'user-1' };
    connectIntervals();
    jest.mocked(useGarminConnection).mockReturnValue(GARMIN_CONNECTED);
    mockCancelDownload.mockResolvedValue(true);
    serveFile(JSON.stringify(ROUTE_FILE));
    global.fetch = mockFetch;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('downloads its Route file from Cloud Storage, never asking Intervals.icu', async () => {
    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data).toEqual({
      points: [
        [52.2297, 21.0122],
        [52.2301, 21.0131],
      ],
      bounds: [
        [52.2297, 21.0122],
        [52.2301, 21.0131],
      ],
    });
    expect(mockStorageRef).toHaveBeenCalledWith(ROUTE_PATH);
    expect(mockGetActivityMap).not.toHaveBeenCalled();
  });

  it('downloads through the Storage rules into the cache directory, never through a download URL', async () => {
    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(downloadedTo()).toEqual([
      expect.stringMatching(new RegExp(`^${CACHE_DIRECTORY}[^/]+\\.json$`)),
    ]);
    expect(mockGetDownloadURL).not.toHaveBeenCalled();
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('deletes the downloaded file once it has read it', async () => {
    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(downloadedTo()).toHaveLength(1);
    expect(filesIn(CACHE_DIRECTORY)).toEqual([]);
  });

  it('downloads each time into a file of its own', async () => {
    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    await act(() => result.current.refetch());

    const [first, second] = downloadedTo();

    expect(second).toBeDefined();
    expect(second).not.toBe(first);
  });

  it('leaves no unhandled rejection behind when the download fails', async () => {
    mockWriteToFile.mockRejectedValue(new Error('No object exists.'));

    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isError).toBe(true));
    expect(mockUnhandledPromiseMadeByThen).not.toHaveBeenCalled();
  });

  it('cancels the download and deletes the file when the screen leaves before it finishes', async () => {
    let failCancelled: (error: Error) => void = () => {};

    mockWriteToFile.mockImplementation(
      (_path, localUri) =>
        new Promise((_resolve, reject) => {
          mockFiles.set(localUri, '{"latlngs":');
          failCancelled = reject;
        }),
    );
    mockCancelDownload.mockImplementation(async () => {
      failCancelled(
        Object.assign(new Error('Cancelled.'), { code: 'storage/cancelled' }),
      );

      return true;
    });

    const { unmount } = await renderGarminRoute();

    await waitFor(() => expect(downloadedTo()).toHaveLength(1));
    await unmount();

    await waitFor(() => expect(mockCancelDownload).toHaveBeenCalled());
    await waitFor(() => expect(filesIn(CACHE_DIRECTORY)).toEqual([]));
  });

  it('works out the bounds when the file leaves them out', async () => {
    serveFile(JSON.stringify({ latlngs: ROUTE_FILE.latlngs }));

    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data?.bounds).toEqual([
      [52.2297, 21.0122],
      [52.2301, 21.0131],
    ]);
  });

  it('has no Route when the file holds fewer than 2 usable points', async () => {
    serveFile(JSON.stringify({ latlngs: [[52.2297, 21.0122], null] }));

    const { result } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    expect(result.current.query.data).toBeNull();
  });

  it.each([
    [
      'missing',
      () =>
        mockWriteToFile.mockRejectedValue(
          Object.assign(new Error('No object exists.'), {
            code: 'storage/object-not-found',
          }),
        ),
    ],
    ['not JSON', () => serveFile('<html>')],
    ['not a Route', () => serveFile(JSON.stringify({ latlngs: 'Kampinos' }))],
    [
      'a pair that is not two numbers',
      () => serveFile(JSON.stringify({ latlngs: [[52.2297, '21.0122']] })),
    ],
    [
      'failing to download partway',
      () =>
        mockWriteToFile.mockImplementation(async (_path, localUri) => {
          mockFiles.set(localUri, '{"latlngs":');
          throw Object.assign(new Error('The download failed.'), {
            code: 'storage/retry-limit-exceeded',
          });
        }),
    ],
    [
      'refused by the Storage rules',
      () =>
        mockWriteToFile.mockRejectedValue(
          Object.assign(new Error('Not authorized.'), {
            code: 'storage/unauthorized',
          }),
        ),
    ],
  ])(
    'is an error the athlete can retry, leaving no file behind, when the file is %s',
    async (_, breakTheFile) => {
      breakTheFile();

      const { result } = await renderGarminRoute();

      await waitFor(() => expect(result.current.query.isError).toBe(true));
      expect(filesIn(CACHE_DIRECTORY)).toEqual([]);

      serveFile(JSON.stringify(ROUTE_FILE));
      await act(() => result.current.refetch());

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      expect(result.current.query.data?.points).toHaveLength(2);
    },
  );

  it.each([
    ['another athlete', 'users/user-2/garminActivities/1/route.json'],
    [
      'a path climbing out of the folder',
      'users/user-1/garminActivities/1/../../../user-2/garminActivities/1/route.json',
    ],
    ['another collection', 'users/user-1/notes/1/route.json'],
    ['no Garmin Activity folder', 'users/user-1/garminActivities/route.json'],
    ['an empty segment', 'users/user-1/garminActivities//route.json'],
    ['a leading slash', '/users/user-1/garminActivities/1/route.json'],
    ['a bucket URL', 'gs://bucket/users/user-1/garminActivities/1/route.json'],
  ])(
    "downloads nothing from a path outside the athlete's own folder: %s",
    async (_, path) => {
      const { result } = await renderGarminRoute(path);

      await waitFor(() => expect(result.current.query.isError).toBe(true));
      expect(mockStorageRef).not.toHaveBeenCalled();
      expect(mockWriteToFile).not.toHaveBeenCalled();
    },
  );

  describe('Health Data Consent', () => {
    it.each([
      ['no Health Data Consent', null],
      ['an outdated Health Data Consent', { consentVersion: 1 }],
      ['a consent record still loading', 'loading' as const],
    ])('downloads nothing with %s', async (_, healthDataConsent) => {
      connectIntervals({ healthDataConsent });

      const { result } = await renderGarminRoute();

      expect(result.current.query.isPending).toBe(true);
      expect(mockStorageRef).not.toHaveBeenCalled();
      expect(mockWriteToFile).not.toHaveBeenCalled();
    });

    it('drops the downloaded Route from memory once the athlete withdraws it', async () => {
      const { result, client, rerender } = await renderGarminRoute();

      await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
      await act(() => {
        setHealthDataConsentWithdrawn(true);
      });
      await rerender({});

      expect(result.current.query.data).toBeUndefined();
      await waitFor(() =>
        expect(
          garminQueries(client).filter(({ state }) => state.data !== undefined),
        ).toEqual([]),
      );
    });
  });

  it.each<[string, GarminConnection]>([
    ['the Garmin Connection loads', { status: 'loading' }],
    ['Garmin is not connected', { status: 'notConnected' }],
    [
      'the athlete removed BH Cycling in Garmin Connect',
      { status: 'endedInGarmin' },
    ],
  ])('downloads nothing while %s', async (_, connection) => {
    jest.mocked(useGarminConnection).mockReturnValue(connection);

    const { result } = await renderGarminRoute();

    expect(result.current.query.isPending).toBe(true);
    expect(mockStorageRef).not.toHaveBeenCalled();
  });

  it('downloads nothing when signed out', async () => {
    mockCurrentUser = null;

    const { result } = await renderGarminRoute();

    expect(result.current.query.isPending).toBe(true);
    expect(mockStorageRef).not.toHaveBeenCalled();
  });

  it('is dropped with the rest of the Garmin data when the Garmin Connection ends', async () => {
    const { result, client } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    await act(() => removeGarminQueries(client));

    expect(garminQueries(client)).toEqual([]);
  });

  it('is kept in memory only while a screen shows it', async () => {
    const { result, client, unmount } = await renderGarminRoute();

    await waitFor(() => expect(result.current.query.isSuccess).toBe(true));
    await unmount();

    await waitFor(() => expect(garminQueries(client)).toEqual([]));
  });
});
