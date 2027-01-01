import { Alert, type AlertButton } from 'react-native';

import '@/test-utils/mockFileSystem';

import { useGarminDisconnect } from '../useGarminDisconnect';
import {
  noteGarminConnection,
  startFirestoreCacheClear,
} from '@/lib/garminCacheClear';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { act, waitFor } from '@testing-library/react-native';

const mockHttpsCallable = jest.fn();
const mockClearPersistence = jest.fn<Promise<void>, []>();

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) =>
      options?.keyPrefix ? `${options.keyPrefix}.${key}` : key,
  }),
}));

jest.mock('@/lib/firebase', () => ({
  firestore: () => ({ clearPersistence: mockClearPersistence }),
  functions: () => ({ httpsCallable: mockHttpsCallable }),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

function alertButton(style: AlertButton['style']): AlertButton {
  const button = mockAlert.mock.calls[0][2]?.find(
    candidate => candidate.style === style,
  );

  if (!button) throw new Error(`The alert has no ${style} button.`);

  return button;
}

const GARMIN_STREAMS_KEY = ['garmin', 'user-1', 'streams', '25085818414'];
const INTERVALS_KEY = ['intervals', 'athlete-1', 'upcoming', '2026-12-26'];

const mockToast = jest.mocked(toast);

type DisconnectResult = Awaited<ReturnType<typeof renderDisconnect>>['result'];

async function tapDisconnect(result: DisconnectResult) {
  await act(() => {
    result.current.handleDisconnect();
  });
}

async function confirmDisconnect(result: DisconnectResult) {
  await tapDisconnect(result);
  await act(async () => {
    await alertButton('destructive').onPress?.();
  });
  await waitFor(() => expect(result.current.disconnecting).toBe(false));
}

function renderDisconnect() {
  return renderHookWithClient(() => useGarminDisconnect());
}

describe('useGarminDisconnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockClearPersistence.mockResolvedValue();
    noteGarminConnection(true);
  });

  it('warns that all Garmin data will be deleted, and ends nothing until the athlete confirms', async () => {
    const { result } = await renderDisconnect();

    await tapDisconnect(result);

    expect(mockAlert).toHaveBeenCalledWith(
      'garmin.disconnect.title',
      'garmin.disconnect.body',
      [
        { text: 'garmin.disconnect.cancel', style: 'cancel' },
        {
          text: 'garmin.disconnect.confirm',
          style: 'destructive',
          onPress: expect.any(Function),
        },
      ],
    );
    expect(mockHttpsCallable).not.toHaveBeenCalled();
  });

  it('ends nothing when the athlete cancels, so the connection stays', async () => {
    const { result } = await renderDisconnect();

    await tapDisconnect(result);

    expect(alertButton('cancel').onPress).toBeUndefined();
    expect(mockHttpsCallable).not.toHaveBeenCalled();
    expect(result.current.disconnecting).toBe(false);
  });

  it('ends the Garmin Connection once the athlete confirms', async () => {
    const mockDisconnectGarmin = jest.fn().mockResolvedValue({ data: {} });

    mockHttpsCallable.mockReturnValue(mockDisconnectGarmin);
    const { result } = await renderDisconnect();

    await tapDisconnect(result);
    await act(async () => {
      await alertButton('destructive').onPress?.();
    });

    await waitFor(() => expect(result.current.disconnecting).toBe(false));
    expect(mockHttpsCallable).toHaveBeenCalledWith('disconnectGarmin');
    expect(mockDisconnectGarmin).toHaveBeenCalledTimes(1);
  });

  it('makes the Firestore cache clear due at the next launch once the connection has ended', async () => {
    mockHttpsCallable.mockReturnValue(
      jest.fn().mockResolvedValue({ data: {} }),
    );
    const { result } = await renderDisconnect();

    await confirmDisconnect(result);
    await startFirestoreCacheClear();

    expect(mockClearPersistence).toHaveBeenCalledTimes(1);
  });

  it('makes no cache clear due when ending the connection fails', async () => {
    mockHttpsCallable.mockReturnValue(
      jest.fn().mockRejectedValue(new Error('internal')),
    );
    const { result } = await renderDisconnect();

    await confirmDisconnect(result);
    await startFirestoreCacheClear();

    expect(mockClearPersistence).not.toHaveBeenCalled();
  });

  it('ends the connection once, however often the athlete confirms while it is ending', async () => {
    const mockDisconnectGarmin = jest.fn(() => new Promise(() => {}));

    mockHttpsCallable.mockReturnValue(mockDisconnectGarmin);
    const { result } = await renderDisconnect();

    await tapDisconnect(result);
    await act(async () => {
      await alertButton('destructive').onPress?.();
    });
    await waitFor(() => expect(result.current.disconnecting).toBe(true));
    mockAlert.mockClear();
    await tapDisconnect(result);
    await act(async () => {
      await alertButton('destructive').onPress?.();
    });

    expect(mockDisconnectGarmin).toHaveBeenCalledTimes(1);
  });

  it('keeps no Garmin data in memory once the connection has ended, and keeps the Intervals data', async () => {
    mockHttpsCallable.mockReturnValue(
      jest.fn().mockResolvedValue({ data: {} }),
    );
    const { result, client } = await renderDisconnect();

    client.setQueryData(GARMIN_STREAMS_KEY, []);
    client.setQueryData(INTERVALS_KEY, []);

    await confirmDisconnect(result);

    await waitFor(() =>
      expect(client.getQueryState(GARMIN_STREAMS_KEY)).toBeUndefined(),
    );
    expect(client.getQueryData(INTERVALS_KEY)).toEqual([]);
    expect(mockToast.error).not.toHaveBeenCalled();
  });

  it('shows an error and keeps the Garmin data when ending the connection fails, so the connection stays', async () => {
    mockHttpsCallable.mockReturnValue(
      jest.fn().mockRejectedValue(new Error('internal')),
    );
    const { result, client } = await renderDisconnect();

    client.setQueryData(GARMIN_STREAMS_KEY, []);

    await confirmDisconnect(result);

    expect(mockToast.error).toHaveBeenCalledWith('garmin.disconnect.failed');
    expect(mockToast.error).toHaveBeenCalledTimes(1);
    expect(client.getQueryData(GARMIN_STREAMS_KEY)).toEqual([]);
  });
});
