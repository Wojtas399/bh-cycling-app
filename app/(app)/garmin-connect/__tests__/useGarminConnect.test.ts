import { Alert, type AlertButton } from 'react-native';

import { useGarminConnect } from '../useGarminConnect';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { useHealthDataConsentRecord } from '@/hooks/useHealthDataConsentRecord';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import { reportError } from '@/lib/errorReporting';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act, waitFor } from '@testing-library/react-native';

const AUTHORIZATION_URL = 'https://connect.garmin.example/authorize?ticket=1';

const mockHttpsCallable = jest.fn();
const mockStartGarminConnection = jest.fn();
const mockOpenAuthSessionAsync = jest.fn();
const mockPromptAsync = jest.fn();
const mockDispatch = jest.fn();
const mockNavigation = { dispatch: mockDispatch };

type PreventRemoveCallback = (event: {
  data: { action: { type: string } };
}) => void;

let mockPreventRemove: {
  prevent: boolean;
  callback: PreventRemoveCallback;
} | null = null;

jest.mock('expo-router', () => ({
  useNavigation: () => mockNavigation,
}));

jest.mock('expo-router/react-navigation', () => ({
  usePreventRemove: (prevent: boolean, callback: PreventRemoveCallback) => {
    mockPreventRemove = { prevent, callback };
  },
}));

jest.mock('expo-auth-session', () => ({
  AuthRequest: jest.fn().mockImplementation(() => ({
    promptAsync: mockPromptAsync,
    codeVerifier: 'verifier-xyz',
  })),
  CodeChallengeMethod: { S256: 'S256' },
  ResponseType: { Code: 'code' },
}));

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openBrowserAsync: jest.fn(),
  openAuthSessionAsync: (url: string, redirectUrl: string) =>
    mockOpenAuthSessionAsync(url, redirectUrl),
}));

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) =>
      options?.keyPrefix ? `${options.keyPrefix}.${key}` : key,
  }),
}));

jest.mock('@/lib/firebase', () => ({
  functions: () => ({ httpsCallable: mockHttpsCallable }),
}));

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

jest.mock('@/hooks/useIntervalsConnection', () => ({
  useIntervalsConnection: jest.fn(),
}));

jest.mock('@/hooks/useHealthDataConsentRecord', () => ({
  useHealthDataConsentRecord: jest.fn(),
}));

jest.mock('@/hooks/useGarminConnection', () => ({
  useGarminConnection: () => ({ status: 'notConnected' }),
}));

const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});
const mockReportError = jest.mocked(reportError);

function mockConsentRecord(consentVersion: number | null) {
  jest.mocked(useHealthDataConsentRecord).mockReturnValue({
    loading: false,
    record: consentVersion === null ? null : { consentVersion },
  });
}

function mockGarminReturnsWith(result: string) {
  mockStartGarminConnection.mockResolvedValue({
    data: { authorizationUrl: AUTHORIZATION_URL },
  });
  mockOpenAuthSessionAsync.mockResolvedValue({
    type: 'success',
    url: `blackhorsecyclingapp://oauth/garmin?result=${result}`,
  });
}

function callableError(code: string) {
  return Object.assign(new Error(code), { code });
}

async function proceed() {
  const rendered = await renderHookWithClient(() => useGarminConnect());

  await act(async () => {
    rendered.result.current.proceed();
  });
  await waitFor(() => expect(rendered.client.isMutating()).toBe(0));
  await settleQueries();

  return rendered;
}

function dispatchRemovesScreen(type: string): boolean {
  expect(mockPreventRemove).not.toBeNull();

  if (!mockPreventRemove?.prevent) return true;

  const action = { type };

  mockDispatch.mockClear();
  mockPreventRemove.callback({ data: { action } });

  return mockDispatch.mock.calls.some(([dispatched]) => dispatched === action);
}

async function startHangingConnection() {
  mockStartGarminConnection.mockResolvedValue({
    data: { authorizationUrl: AUTHORIZATION_URL },
  });
  mockOpenAuthSessionAsync.mockReturnValue(new Promise(() => {}));

  const rendered = await renderHookWithClient(() => useGarminConnect());

  await act(async () => {
    rendered.result.current.proceed();
  });
  await settleQueries();

  return rendered;
}

function alertButtons(): AlertButton[] {
  const buttons = mockAlert.mock.calls[0][2];

  if (!buttons) throw new Error('The alert was shown without buttons.');

  return buttons;
}

describe('useGarminConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPreventRemove = null;
    setHealthDataConsentWithdrawn(false);
    jest.mocked(useIntervalsConnection).mockReturnValue({
      isConnected: true,
      athleteName: null,
      athleteId: 'athlete-1',
      accessToken: 'token-1',
      scope: 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:READ',
      loading: false,
    });
    mockConsentRecord(HEALTH_DATA_CONSENT_VERSION);
    mockHttpsCallable.mockImplementation((name: string) =>
      name === 'startGarminConnection' ? mockStartGarminConnection : jest.fn(),
    );
  });

  describe('without a current Health Data Consent', () => {
    beforeEach(() => mockConsentRecord(HEALTH_DATA_CONSENT_VERSION - 1));

    it('says the consent comes first', async () => {
      const { result } = await renderHookWithClient(() => useGarminConnect());

      expect(result.current.needsConsent).toBe(true);
    });

    it('asks for the consent before going to Garmin', async () => {
      await proceed();

      expect(mockAlert).toHaveBeenCalledWith(
        'intervals.healthDataConsentPrompt.title',
        expect.any(String),
        expect.any(Array),
      );
      expect(mockStartGarminConnection).not.toHaveBeenCalled();
      expect(mockOpenAuthSessionAsync).not.toHaveBeenCalled();
    });

    it('connects nothing when the athlete cancels the consent', async () => {
      await proceed();

      const cancel = alertButtons().find(({ style }) => style === 'cancel');

      await act(async () => {
        cancel?.onPress?.();
      });

      expect(mockPromptAsync).not.toHaveBeenCalled();
      expect(mockStartGarminConnection).not.toHaveBeenCalled();
      expect(mockOpenAuthSessionAsync).not.toHaveBeenCalled();
    });
  });

  it('goes straight to Garmin under a current Health Data Consent', async () => {
    mockGarminReturnsWith('connected');

    const { result } = await proceed();

    expect(result.current.needsConsent).toBe(false);
    expect(mockAlert).not.toHaveBeenCalled();
    expect(mockOpenAuthSessionAsync).toHaveBeenCalledWith(
      AUTHORIZATION_URL,
      'blackhorsecyclingapp://oauth/garmin',
    );
  });

  it('shows the athlete is connected when Garmin returns connected', async () => {
    mockGarminReturnsWith('connected');

    const { result } = await proceed();

    expect(result.current.outcome).toBe('connected');
  });

  it('says nothing was connected when the athlete declines on Garmin', async () => {
    mockGarminReturnsWith('denied');

    const { result } = await proceed();

    expect(result.current.outcome).toBe('denied');
  });

  it('says the connections are full when Garmin returns the user cap', async () => {
    mockGarminReturnsWith('capReached');

    const { result } = await proceed();

    expect(result.current.outcome).toBe('capReached');
  });

  it('says the connections are full, without opening the browser, when the backend refuses at the user cap', async () => {
    mockStartGarminConnection.mockRejectedValue(
      callableError('resource-exhausted'),
    );

    const { result } = await proceed();

    expect(result.current.outcome).toBe('capReached');
    expect(mockOpenAuthSessionAsync).not.toHaveBeenCalled();
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it('shows an error when Garmin returns an error', async () => {
    mockGarminReturnsWith('error');

    const { result } = await proceed();

    expect(result.current.outcome).toBe('error');
  });

  it('shows nothing and connects nothing when the athlete closes the browser', async () => {
    mockStartGarminConnection.mockResolvedValue({
      data: { authorizationUrl: AUTHORIZATION_URL },
    });
    mockOpenAuthSessionAsync.mockResolvedValue({ type: 'cancel' });

    const { result } = await proceed();

    expect(result.current.outcome).toBeNull();
    expect(mockStartGarminConnection).toHaveBeenCalledTimes(1);
  });

  it('shows an error, without opening the browser, when the backend call fails', async () => {
    mockStartGarminConnection.mockRejectedValue(callableError('internal'));

    const { result } = await proceed();

    expect(result.current.outcome).toBe('error');
    expect(mockOpenAuthSessionAsync).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalled();
  });

  it('shows an error, without opening the browser, when the backend returns no authorization URL', async () => {
    mockStartGarminConnection.mockResolvedValue({ data: {} });

    const { result } = await proceed();

    expect(result.current.outcome).toBe('error');
    expect(mockOpenAuthSessionAsync).not.toHaveBeenCalled();
  });

  it('clears the last outcome when the athlete tries again', async () => {
    mockGarminReturnsWith('denied');

    const { result } = await proceed();

    mockOpenAuthSessionAsync.mockReturnValue(new Promise(() => {}));

    await act(async () => {
      result.current.proceed();
    });
    await settleQueries();

    expect(result.current.busy).toBe(true);
    expect(result.current.outcome).toBeNull();
  });

  it('starts Garmin once while a connection is already starting', async () => {
    mockStartGarminConnection.mockResolvedValue({
      data: { authorizationUrl: AUTHORIZATION_URL },
    });
    mockOpenAuthSessionAsync.mockReturnValue(new Promise(() => {}));

    const { result } = await renderHookWithClient(() => useGarminConnect());

    await act(async () => {
      result.current.proceed();
    });
    await settleQueries();
    await act(async () => {
      result.current.proceed();
    });

    expect(mockStartGarminConnection).toHaveBeenCalledTimes(1);
  });

  it('blocks only going back while Garmin is connecting, and dispatches any other removal again so it still goes through', async () => {
    const { result } = await startHangingConnection();

    expect(result.current.busy).toBe(true);
    expect(dispatchRemovesScreen('GO_BACK')).toBe(false);
    expect(dispatchRemovesScreen('POP')).toBe(false);
    expect(dispatchRemovesScreen('REPLACE')).toBe(true);
    expect(dispatchRemovesScreen('RESET')).toBe(true);
  });

  it('allows going back when idle', async () => {
    const { result } = await renderHookWithClient(() => useGarminConnect());

    expect(result.current.busy).toBe(false);
    expect(dispatchRemovesScreen('GO_BACK')).toBe(true);
    expect(dispatchRemovesScreen('POP')).toBe(true);
  });

  it('allows going back once Garmin has answered', async () => {
    mockGarminReturnsWith('denied');

    const { result } = await proceed();

    expect(result.current.busy).toBe(false);
    expect(dispatchRemovesScreen('GO_BACK')).toBe(true);
  });
});
