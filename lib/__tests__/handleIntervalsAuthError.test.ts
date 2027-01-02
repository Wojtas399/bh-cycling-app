import { handleIntervalsAuthError } from '../handleIntervalsAuthError';
import { getHealthDataConsentWithdrawn } from '../healthDataConsentWithdrawalStore';
import { getAthleteSettings } from '../intervalsApi';
import {
  getNeedsReconnect,
  setNeedsReconnect,
} from '../intervalsReconnectStore';
import { createQueryClient } from '../queryClient';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { useAthleteSettings } from '@/hooks/useAthleteSettings';
import { useHealthDataConsentRecord } from '@/hooks/useHealthDataConsentRecord';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act, waitFor } from '@testing-library/react-native';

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

jest.mock('../intervalsApi', () => ({
  ...jest.requireActual('../intervalsApi'),
  getAthleteSettings: jest.fn(),
}));

jest.mock('@/hooks/useIntervalsConnection', () => ({
  useIntervalsConnection: jest.fn(),
}));

jest.mock('@/hooks/useHealthDataConsentRecord', () => ({
  useHealthDataConsentRecord: jest.fn(),
}));

const mockGetAthleteSettings = jest.mocked(getAthleteSettings);

function connectIntervals() {
  jest.mocked(useIntervalsConnection).mockReturnValue({
    isConnected: true,
    athleteName: null,
    athleteId: 'athlete-1',
    accessToken: 'token-1',
    scope: null,
    loading: false,
  });
  jest.mocked(useHealthDataConsentRecord).mockReturnValue({
    loading: false,
    record: { consentVersion: HEALTH_DATA_CONSENT_VERSION },
  });
}

describe('handleIntervalsAuthError', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setNeedsReconnect(false);
    mockDelete.mockResolvedValue(undefined);
  });

  it('stops a mounted read, so no further request goes out with the refused token', async () => {
    connectIntervals();
    mockGetAthleteSettings.mockResolvedValue({ ftp: 265 });
    const { result, rerender, client } = await renderHookWithClient(() =>
      useAthleteSettings(),
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    await act(() => handleIntervalsAuthError(client));
    await rerender(undefined);
    await settleQueries();

    expect(mockGetAthleteSettings).toHaveBeenCalledTimes(1);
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
