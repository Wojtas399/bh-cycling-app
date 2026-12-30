import { useGarminConnection } from '../useGarminConnection';
import { noteGarminConnection } from '@/lib/garminCacheClear';
import { FirestoreTimestamp } from '@/test-utils/firestore';
import { act, renderHook } from '@testing-library/react-native';

type SnapshotListener = (
  snapshot: { data: () => Record<string, unknown> | undefined } | null,
  error?: Error,
) => void;

const mockOnSnapshot = jest.fn<() => void, [onNext: SnapshotListener]>();
const mockDoc = jest.fn(() => ({ onSnapshot: mockOnSnapshot }));
let mockCurrentUser: { uid: string } | null = { uid: 'user-1' };

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
  firestore: () => ({ doc: mockDoc }),
}));

jest.mock('@/lib/garminCacheClear', () => ({
  noteGarminConnection: jest.fn(),
}));

const mockNoteGarminConnection = jest.mocked(noteGarminConnection);

async function emitSnapshot(data: Record<string, unknown> | undefined) {
  const onNext = mockOnSnapshot.mock.calls[0][0];

  await act(() => {
    onNext({ data: () => data });
  });
}

const CONNECTED_AT = FirestoreTimestamp.fromDate(new Date(2026, 11, 26, 9, 30));
const NOT_CONNECTED = { status: 'notConnected' };

describe('useGarminConnection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUser = { uid: 'user-1' };
  });

  it("is loading before the athlete's connection document is read", async () => {
    const { result } = await renderHook(() => useGarminConnection());

    expect(result.current).toEqual({ status: 'loading' });
    expect(mockDoc).toHaveBeenCalledWith('users/user-1/integrations/garmin');
  });

  it('is connected since the local day the athlete connected', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({ state: 'connected', connectedAt: CONNECTED_AT });

    expect(result.current).toEqual({
      status: 'connected',
      connectedOn: '2026-12-26',
      partialPermissions: false,
    });
  });

  it('carries partial permissions when some data is off in Garmin Connect', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({
      state: 'connected',
      connectedAt: CONNECTED_AT,
      partialPermissions: true,
    });

    expect(result.current).toEqual({
      status: 'connected',
      connectedOn: '2026-12-26',
      partialPermissions: true,
    });
  });

  it('ignores fields it does not know, such as the last error', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({
      state: 'connected',
      connectedAt: CONNECTED_AT,
      partialPermissions: false,
      lastError: 'deliveryFailed',
    });

    expect(result.current).toEqual({
      status: 'connected',
      connectedOn: '2026-12-26',
      partialPermissions: false,
    });
  });

  it('is ended in Garmin Connect when the athlete removed BH Cycling there', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({ state: 'endedInGarmin' });

    expect(result.current).toEqual({ status: 'endedInGarmin' });
  });

  it('is not connected when no document exists', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot(undefined);

    expect(result.current).toEqual(NOT_CONNECTED);
  });

  it('is not connected when the document has no state', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({ connectedAt: CONNECTED_AT });

    expect(result.current).toEqual(NOT_CONNECTED);
  });

  it.each([
    ['an unknown state', { state: 'paused' }],
    ['a connection with no date', { state: 'connected' }],
    [
      'a date that is not a timestamp',
      { state: 'connected', connectedAt: '2026-12-26' },
    ],
    [
      'partial permissions that are not a boolean',
      {
        state: 'connected',
        connectedAt: CONNECTED_AT,
        partialPermissions: 'yes',
      },
    ],
  ])('is not connected for a malformed document: %s', async (_, data) => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot(data);

    expect(result.current).toEqual(NOT_CONNECTED);
  });

  it('turns not connected when the backend deletes the document mid-session', async () => {
    const { result } = await renderHook(() => useGarminConnection());

    await emitSnapshot({ state: 'connected', connectedAt: CONNECTED_AT });
    await emitSnapshot(undefined);

    expect(result.current).toEqual(NOT_CONNECTED);
  });

  it('notes, for the Firestore cache clear, that Garmin data may be cached once connected', async () => {
    await renderHook(() => useGarminConnection());

    expect(mockNoteGarminConnection).not.toHaveBeenCalled();

    await emitSnapshot({ state: 'connected', connectedAt: CONNECTED_AT });

    expect(mockNoteGarminConnection).toHaveBeenLastCalledWith(true);
  });

  it.each([
    ['the backend deletes the document', undefined],
    [
      'the athlete removes BH Cycling in Garmin Connect',
      { state: 'endedInGarmin' },
    ],
  ])(
    'notes, for the Firestore cache clear, that the connection ended when %s',
    async (_, data) => {
      await renderHook(() => useGarminConnection());

      await emitSnapshot({ state: 'connected', connectedAt: CONNECTED_AT });
      await emitSnapshot(data);

      expect(mockNoteGarminConnection).toHaveBeenLastCalledWith(false);
    },
  );

  it('is not connected, rather than loading for ever, when the listener errors', async () => {
    const { result } = await renderHook(() => useGarminConnection());
    const onNext = mockOnSnapshot.mock.calls[0][0];

    await act(() => {
      onNext(null, new Error('permission-denied'));
    });

    expect(result.current).toEqual(NOT_CONNECTED);
  });

  it('is not connected and not loading when signed out, without listening', async () => {
    mockCurrentUser = null;

    const { result } = await renderHook(() => useGarminConnection());

    expect(result.current).toEqual(NOT_CONNECTED);
    expect(mockDoc).not.toHaveBeenCalled();
  });

  it('listens once, however often it re-renders', async () => {
    const { rerender } = await renderHook(() => useGarminConnection());

    await rerender({});
    await rerender({});

    expect(mockOnSnapshot).toHaveBeenCalledTimes(1);
  });

  it('stops listening when unmounted', async () => {
    const unsubscribe = jest.fn();

    mockOnSnapshot.mockReturnValueOnce(unsubscribe);

    const { unmount } = await renderHook(() => useGarminConnection());

    await unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
