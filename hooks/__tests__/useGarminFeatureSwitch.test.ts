import { useGarminFeatureSwitch } from '../useGarminFeatureSwitch';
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

async function emitSnapshot(data: Record<string, unknown> | undefined) {
  const onNext = mockOnSnapshot.mock.calls[0][0];

  await act(() => {
    onNext({ data: () => data });
  });
}

const OFF = { loading: false, enabled: false };

describe('useGarminFeatureSwitch', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUser = { uid: 'user-1' };
  });

  it('is loading, and off, before the switch document is read', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    expect(result.current).toEqual({ loading: true, enabled: false });
    expect(mockDoc).toHaveBeenCalledWith('config/garminConnection');
  });

  it('is on when the owner has turned it on', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot({ enabled: true });

    expect(result.current).toEqual({ loading: false, enabled: true });
  });

  it('is off when the owner has turned it off', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot({ enabled: false });

    expect(result.current).toEqual(OFF);
  });

  it('is off when the switch document is missing', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot(undefined);

    expect(result.current).toEqual(OFF);
  });

  it('is off when the document has no enabled field', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot({});

    expect(result.current).toEqual(OFF);
  });

  it('is off when enabled is not a boolean', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot({ enabled: 'true' });

    expect(result.current).toEqual(OFF);
  });

  it('turns off when the owner turns it off mid-session', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());

    await emitSnapshot({ enabled: true });
    await emitSnapshot({ enabled: false });

    expect(result.current).toEqual(OFF);
  });

  it('is off, rather than loading for ever, when the listener errors', async () => {
    const { result } = await renderHook(() => useGarminFeatureSwitch());
    const onNext = mockOnSnapshot.mock.calls[0][0];

    await act(() => {
      onNext(null, new Error('permission-denied'));
    });

    expect(result.current).toEqual(OFF);
  });

  it('is off and not loading when signed out, without listening', async () => {
    mockCurrentUser = null;

    const { result } = await renderHook(() => useGarminFeatureSwitch());

    expect(result.current).toEqual(OFF);
    expect(mockDoc).not.toHaveBeenCalled();
  });

  it('stops listening when unmounted', async () => {
    const unsubscribe = jest.fn();

    mockOnSnapshot.mockReturnValueOnce(unsubscribe);

    const { unmount } = await renderHook(() => useGarminFeatureSwitch());

    await unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
