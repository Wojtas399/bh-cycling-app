import { handleIntervalsAuthError } from '../handleIntervalsAuthError';
import { getHealthDataConsentWithdrawn } from '../healthDataConsentWithdrawalStore';
import {
  getNeedsReconnect,
  setNeedsReconnect,
} from '../intervalsReconnectStore';
import { createQueryClient } from '../queryClient';

const INTERVALS_KEY = ['intervals', 'athlete-1', 'upcoming', '2026-10-11'];
const GARMIN_STREAMS_KEY = ['garmin', 'user-1', 'streams', '25085818414'];

const mockDelete = jest.fn();
const mockDoc = jest.fn(() => ({ delete: mockDelete }));
const mockHttpsCallable = jest.fn();

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: { uid: 'user-1' } }),
  firestore: () => ({ doc: mockDoc }),
  functions: () => ({ httpsCallable: mockHttpsCallable }),
}));

describe('handleIntervalsAuthError', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockDelete.mockResolvedValue(undefined);
  });

  it('marks needs-reconnect before anything else', async () => {
    let needsReconnectAtWipe: boolean | undefined;
    const client = createQueryClient();
    const removeQueries = client.removeQueries.bind(client);

    jest.spyOn(client, 'removeQueries').mockImplementation(filters => {
      needsReconnectAtWipe = getNeedsReconnect();
      removeQueries(filters);
    });

    await handleIntervalsAuthError(client);

    expect(needsReconnectAtWipe).toBe(true);
  });

  it('wipes the Intervals queries, then deletes the integration document', async () => {
    const client = createQueryClient();

    client.setQueryData(INTERVALS_KEY, []);
    client.setQueryData(['other'], 'kept');

    await handleIntervalsAuthError(client);

    expect(getNeedsReconnect()).toBe(true);
    expect(client.getQueryData(INTERVALS_KEY)).toBeUndefined();
    expect(client.getQueryData(['other'])).toBe('kept');
    expect(mockDoc).toHaveBeenCalledWith('users/user-1/integrations/intervals');
    expect(mockDelete).toHaveBeenCalled();
  });

  it('leaves the Health Data Consent and the Garmin Connection alone, since losing access is not a disconnect', async () => {
    const client = createQueryClient();

    client.setQueryData(GARMIN_STREAMS_KEY, []);

    await handleIntervalsAuthError(client);

    expect(mockDoc).toHaveBeenCalledTimes(1);
    expect(mockDoc).toHaveBeenCalledWith('users/user-1/integrations/intervals');
    expect(mockHttpsCallable).not.toHaveBeenCalled();
    expect(getHealthDataConsentWithdrawn()).toBe(false);
    expect(client.getQueryData(GARMIN_STREAMS_KEY)).toEqual([]);
  });

  it('still flags the reconnect and wipes the Intervals queries when deleting the integration document fails', async () => {
    const client = createQueryClient();

    client.setQueryData(INTERVALS_KEY, []);
    mockDelete.mockRejectedValueOnce(new Error('offline'));

    await expect(handleIntervalsAuthError(client)).rejects.toThrow('offline');

    expect(getNeedsReconnect()).toBe(true);
    expect(client.getQueryData(INTERVALS_KEY)).toBeUndefined();
  });
});
