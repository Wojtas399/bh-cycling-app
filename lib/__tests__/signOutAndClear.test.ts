import '@/test-utils/mockFileSystem';

import {
  noteGarminConnection,
  startFirestoreCacheClear,
} from '../garminCacheClear';
import {
  getHealthDataConsentWithdrawn,
  setHealthDataConsentWithdrawn,
} from '../healthDataConsentWithdrawalStore';
import {
  getNeedsReconnect,
  setNeedsReconnect,
} from '../intervalsReconnectStore';
import { queryClient } from '../queryClient';
import { signOutAndClear } from '../signOutAndClear';

const callOrder: string[] = [];
const mockAuthSignOut = jest.fn(async () => {
  callOrder.push('auth.signOut');
});
const mockGoogleSignOut = jest.fn(async () => {
  callOrder.push('google.signOut');
});

const mockTerminate = jest.fn(async () => {
  callOrder.push('firestore.terminate');
});
const mockClearPersistence = jest.fn(async () => {
  callOrder.push('firestore.clearPersistence');
});

jest.mock('../firebase', () => ({
  auth: () => ({ signOut: mockAuthSignOut }),
  firestore: () => ({
    terminate: mockTerminate,
    clearPersistence: mockClearPersistence,
  }),
  GoogleSignin: { signOut: () => mockGoogleSignOut() },
}));

describe('signOutAndClear', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    callOrder.length = 0;
    setNeedsReconnect(false);
  });

  it("drops the athlete's data from memory, signs out of Google and Firebase, then deletes Firestore's copy on disk", async () => {
    const intervalsKey = ['intervals', 'athlete-1', 'wellness', '2026-11-02'];
    const garminKey = ['garmin', 'user-1', 'streams', '25085818414'];

    queryClient.setQueryData(intervalsKey, { restingHR: 48 });
    queryClient.setQueryData(garminKey, { heartRate: [120, 130] });

    await signOutAndClear();

    expect(queryClient.getQueryData(intervalsKey)).toBeUndefined();
    expect(queryClient.getQueryData(garminKey)).toBeUndefined();
    expect(queryClient.getQueryCache().getAll()).toEqual([]);
    expect(mockGoogleSignOut).toHaveBeenCalledTimes(1);
    expect(callOrder.filter(call => call !== 'google.signOut')).toEqual([
      'auth.signOut',
      'firestore.terminate',
      'firestore.clearPersistence',
    ]);
  });

  it('makes the Firestore cache clear due at the next launch, so no Garmin data stays on the phone', async () => {
    noteGarminConnection(true);

    await signOutAndClear();
    mockClearPersistence.mockClear();
    await startFirestoreCacheClear();

    expect(mockClearPersistence).toHaveBeenCalledTimes(1);
  });

  it('resets the reconnect store', async () => {
    setNeedsReconnect(true);

    await signOutAndClear();

    expect(getNeedsReconnect()).toBe(false);
  });

  it("forgets a Health Data Consent withdrawn on this device, so the next athlete's own consent counts", async () => {
    setHealthDataConsentWithdrawn(true);

    await signOutAndClear();

    expect(getHealthDataConsentWithdrawn()).toBe(false);
  });

  it('resolves when Firestore cannot be cleared, since the athlete is already signed out', async () => {
    mockTerminate.mockRejectedValueOnce(new Error('firestore busy'));

    await expect(signOutAndClear()).resolves.toBeUndefined();
  });

  it('still signs out of Firebase when Google sign-out fails', async () => {
    mockGoogleSignOut.mockRejectedValueOnce(new Error('no google session'));

    await signOutAndClear();

    expect(mockAuthSignOut).toHaveBeenCalledTimes(1);
  });

  it('still signs out of Firebase when Google sign-out throws before returning a promise', async () => {
    mockGoogleSignOut.mockImplementationOnce(() => {
      throw new Error('no google session');
    });

    await signOutAndClear();

    expect(mockAuthSignOut).toHaveBeenCalledTimes(1);
  });
});
