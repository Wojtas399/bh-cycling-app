import { usePreferences } from '../usePreferences';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { act } from '@testing-library/react-native';

type SnapshotListener = (
  snapshot: { data: () => Record<string, unknown> | undefined } | null,
  error?: Error,
) => void;

const mockOnSnapshot = jest.fn<() => void, [onNext: SnapshotListener]>();
const mockSet = jest.fn<Promise<void>, [data: Record<string, unknown>]>();
const mockDoc = jest.fn(() => ({ onSnapshot: mockOnSnapshot, set: mockSet }));
let mockCurrentUser: { uid: string } | null = { uid: 'user-1' };

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: mockCurrentUser }),
  firestore: () => ({ doc: mockDoc }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) =>
      options?.keyPrefix ? `${options.keyPrefix}.${key}` : key,
  }),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

async function emitSnapshot(data: Record<string, unknown> | undefined) {
  const onNext = mockOnSnapshot.mock.calls[0][0];

  await act(() => {
    onNext({ data: () => data });
  });
}

describe('usePreferences', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUser = { uid: 'user-1' };
    mockSet.mockResolvedValue(undefined);
  });

  it("keeps Weight off while the athlete's preferences are loading", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    expect(result.current).toMatchObject({
      loading: true,
      weightEnabled: false,
    });
    expect(mockDoc).toHaveBeenCalledWith('users/user-1/preferences/features');
  });

  it('keeps Weight off for an athlete who never set their preferences', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: false,
    });
  });

  it('turns Weight on for an athlete who stored it on', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({ weightEnabled: true });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: true,
    });
  });

  it("stores Weight turned on under the athlete's account", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);
    await act(() => {
      result.current.setWeightEnabled(true);
    });

    expect(mockDoc).toHaveBeenLastCalledWith(
      'users/user-1/preferences/features',
    );
    expect(mockSet).toHaveBeenCalledWith({ weightEnabled: true });
  });

  it('tells the athlete when storing Weight fails, so the switch going back is not silent', async () => {
    mockSet.mockRejectedValue(new Error('permission-denied'));

    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);
    await act(() => {
      result.current.setWeightEnabled(true);
    });

    expect(jest.mocked(toast).error).toHaveBeenCalledWith(
      'settings.features.weight.saveError',
    );
  });

  it('keeps Weight off and is not loading when signed out, without listening', async () => {
    mockCurrentUser = null;

    const { result } = await renderHookWithClient(() => usePreferences());

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: false,
    });
    expect(mockDoc).not.toHaveBeenCalled();
  });

  it('keeps Weight off, rather than loading for ever, when the snapshot listener errors', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());
    const onNext = mockOnSnapshot.mock.calls[0][0];

    await act(() => {
      onNext(null, new Error('permission-denied'));
    });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: false,
    });
  });

  it('stops listening when unmounted', async () => {
    const unsubscribe = jest.fn();

    mockOnSnapshot.mockReturnValueOnce(unsubscribe);

    const { unmount } = await renderHookWithClient(() => usePreferences());

    await unmount();

    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
