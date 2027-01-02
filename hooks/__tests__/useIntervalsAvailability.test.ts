import { useIntervalsAvailability } from '../useIntervalsAvailability';
import { useIntervalsConnection } from '../useIntervalsConnection';
import { setNeedsReconnect } from '@/lib/intervalsReconnectStore';
import { act, renderHook } from '@testing-library/react-native';

jest.mock('../useIntervalsConnection', () => ({
  useIntervalsConnection: jest.fn(),
}));

const mockUseIntervalsConnection = jest.mocked(useIntervalsConnection);

const CONNECTED = {
  isConnected: true,
  athleteName: 'Athlete',
  athleteId: 'athlete-1',
  accessToken: 'token-1',
  scope: null,
  loading: false,
};

describe('useIntervalsAvailability', () => {
  beforeEach(() => {
    setNeedsReconnect(false);
  });

  it.each([
    ['not connected', { isConnected: false, accessToken: null }],
    ['connected without a token', { accessToken: null }],
    ['connected without an athlete id', { athleteId: null }],
  ])('is unavailable when %s', async (_name, overrides) => {
    mockUseIntervalsConnection.mockReturnValue({ ...CONNECTED, ...overrides });

    const { result } = await renderHook(() => useIntervalsAvailability());

    expect(result.current).toEqual({
      availability: 'unavailable',
      credentials: null,
    });
  });

  it('turns unavailable, withholding the token, once a reconnect is needed', async () => {
    mockUseIntervalsConnection.mockReturnValue(CONNECTED);

    const { result } = await renderHook(() => useIntervalsAvailability());

    await act(() => {
      setNeedsReconnect(true);
    });

    expect(result.current).toEqual({
      availability: 'unavailable',
      credentials: null,
    });
  });
});
