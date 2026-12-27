import { usePreferences } from '../usePreferences';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { act } from '@testing-library/react-native';

type SnapshotListener = (
  snapshot: { data: () => Record<string, unknown> | undefined } | null,
  error?: Error,
) => void;

const mockOnSnapshot = jest.fn<() => void, [onNext: SnapshotListener]>();
const mockSet = jest.fn<
  Promise<void>,
  [data: Record<string, unknown>, options: { merge: boolean }]
>();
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

  it("keeps Weight and Wellness off while the athlete's preferences are loading, so neither is read before the athlete's choice is known", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    expect(result.current).toMatchObject({
      loading: true,
      weightEnabled: false,
      wellnessEnabled: false,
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

  it('turns Wellness on for an athlete who never set their preferences', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);

    expect(result.current).toMatchObject({
      loading: false,
      wellnessEnabled: true,
    });
  });

  it('keeps Wellness on for an athlete who stored only Weight, as before the Wellness switch existed', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({ weightEnabled: true });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: true,
      wellnessEnabled: true,
    });
  });

  it('turns Wellness off for an athlete who stored only Wellness off, keeping Weight off', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({ wellnessEnabled: false });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: false,
      wellnessEnabled: false,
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

  it('reads the Health Data Consent version the athlete declined, keeping their switches', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({
      weightEnabled: true,
      declinedHealthDataConsentVersion: 3,
    });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: true,
      wellnessEnabled: true,
      declinedHealthDataConsentVersion: 3,
    });
  });

  it.each([
    ['who never set their preferences', undefined],
    ['who stored only their switches', { wellnessEnabled: false }],
  ])(
    'counts an athlete %s as not having declined the Health Data Consent',
    async (_, data) => {
      const { result } = await renderHookWithClient(() => usePreferences());

      await emitSnapshot(data);

      expect(result.current).toMatchObject({
        loading: false,
        declinedHealthDataConsentVersion: null,
      });
    },
  );

  it("stores the current Health Data Consent version as declined under the athlete's account, merged so the switches stay, and says where the consent can still be given", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({ weightEnabled: true });
    await act(() => {
      result.current.declineHealthDataConsent();
    });

    expect(mockDoc).toHaveBeenLastCalledWith(
      'users/user-1/preferences/features',
    );
    expect(mockSet).toHaveBeenCalledWith(
      { declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION },
      { merge: true },
    );
    expect(jest.mocked(toast).success).toHaveBeenCalledWith(
      'intervals.healthDataConsentPrompt.declined',
    );
  });

  it('tells the athlete when storing the refusal fails, so they know to try again', async () => {
    mockSet.mockRejectedValue(new Error('permission-denied'));

    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);
    await act(() => {
      result.current.declineHealthDataConsent();
    });

    expect(jest.mocked(toast).error).toHaveBeenCalledWith(
      'intervals.healthDataConsentPrompt.declineError',
    );
    expect(jest.mocked(toast).success).not.toHaveBeenCalled();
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
    expect(mockSet).toHaveBeenCalledWith(
      { weightEnabled: true },
      { merge: true },
    );
  });

  it("stores Wellness turned off under the athlete's account, merged so Weight's choice stays", async () => {
    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot({ weightEnabled: true });
    await act(() => {
      result.current.setWellnessEnabled(false);
    });

    expect(mockDoc).toHaveBeenLastCalledWith(
      'users/user-1/preferences/features',
    );
    expect(mockSet).toHaveBeenCalledWith(
      { wellnessEnabled: false },
      { merge: true },
    );
  });

  it('tells the athlete when storing Wellness fails, so the switch going back is not silent', async () => {
    mockSet.mockRejectedValue(new Error('permission-denied'));

    const { result } = await renderHookWithClient(() => usePreferences());

    await emitSnapshot(undefined);
    await act(() => {
      result.current.setWellnessEnabled(false);
    });

    expect(jest.mocked(toast).error).toHaveBeenCalledWith(
      'settings.features.wellness.saveError',
    );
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

  it('falls back to Weight off and Wellness on, rather than loading for ever, when the snapshot listener errors', async () => {
    const { result } = await renderHookWithClient(() => usePreferences());
    const onNext = mockOnSnapshot.mock.calls[0][0];

    await act(() => {
      onNext(null, new Error('permission-denied'));
    });

    expect(result.current).toMatchObject({
      loading: false,
      weightEnabled: false,
      wellnessEnabled: true,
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
