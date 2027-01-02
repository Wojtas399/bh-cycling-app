import { Alert, Platform } from 'react-native';

import { useGarminConnect } from '../useGarminConnect';
import { HEALTH_DATA_CONSENT_VERSION } from '@/constants/legal';
import { useHealthDataConsentRecord } from '@/hooks/useHealthDataConsentRecord';
import { useIntervalsConnection } from '@/hooks/useIntervalsConnection';
import { reportError } from '@/lib/errorReporting';
import { GarminReturnUnreadableError } from '@/lib/garminAuthSession';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { act, waitFor } from '@testing-library/react-native';

const AUTHORIZATION_URL = 'https://connect.garmin.example/authorize?ticket=1';
const SECRET = 'Qm9va2luZy1hdHRlbXB0LXNlY3JldC0zMi1ieXRlcw_';
const STATE = `staging.${SECRET}`;
const CODE = 'c0de-from-the-sign-in';
const IOS_RETURN = 'https://bh-cycling.web.app/oauth/garmin';
const ANDROID_RETURN = 'blackhorsecyclingapp://oauth/garmin';

const mockHttpsCallable = jest.fn();
const mockStartGarminConnection = jest.fn();
const mockCompleteGarminConnection = jest.fn();
let mockAppEnv: unknown = 'staging';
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
  openAuthSessionAsync: (...args: unknown[]) =>
    mockOpenAuthSessionAsync(...args),
}));

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    get expoConfig() {
      return { extra: { appEnv: mockAppEnv } };
    },
  },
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

function mockSignInReturnsTo(url: string) {
  mockStartGarminConnection.mockResolvedValue({
    data: { authorizationUrl: AUTHORIZATION_URL },
  });
  mockOpenAuthSessionAsync.mockResolvedValue({ type: 'success', url });
}

function mockGarminConnectionFinishesWith(result: string) {
  mockSignInReturnsTo(`${IOS_RETURN}?code=${CODE}&state=${STATE}`);
  mockCompleteGarminConnection.mockResolvedValue({ data: { result } });
}

function reportedText(): string {
  return mockReportError.mock.calls
    .map(([error]) =>
      error instanceof Error
        ? `${error.name} ${error.message} ${error.stack}`
        : JSON.stringify(error),
    )
    .join('\n');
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

describe('useGarminConnect', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockPreventRemove = null;
    mockAppEnv = 'staging';
    jest.replaceProperty(Platform, 'OS', 'ios');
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
    mockHttpsCallable.mockImplementation((name: string) => {
      if (name === 'startGarminConnection') return mockStartGarminConnection;

      if (name === 'completeGarminConnection') {
        return mockCompleteGarminConnection;
      }

      return jest.fn();
    });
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
  });

  it('goes straight to Garmin under a current Health Data Consent', async () => {
    mockGarminConnectionFinishesWith('connected');

    const { result } = await proceed();

    expect(result.current.needsConsent).toBe(false);
    expect(mockAlert).not.toHaveBeenCalled();
    expect(mockOpenAuthSessionAsync).toHaveBeenCalledWith(
      AUTHORIZATION_URL,
      expect.any(String),
      expect.anything(),
    );
  });

  it.each(['production', 'staging', 'dev'])(
    'starts the connection naming the %s app as the one to return to',
    async appEnv => {
      mockAppEnv = appEnv;
      mockGarminConnectionFinishesWith('connected');

      await proceed();

      expect(mockStartGarminConnection).toHaveBeenCalledWith({
        returnTo: appEnv,
      });
    },
  );

  it('shows an error, without starting, when the app names no environment Garmin can return to', async () => {
    mockAppEnv = undefined;

    const { result } = await proceed();

    expect(result.current.outcome).toBe('error');
    expect(mockStartGarminConnection).not.toHaveBeenCalled();
    expect(mockReportError).toHaveBeenCalled();
  });

  it('on iOS waits in the sign-in session for the shared website address', async () => {
    mockGarminConnectionFinishesWith('connected');

    await proceed();

    expect(mockOpenAuthSessionAsync).toHaveBeenCalledWith(
      AUTHORIZATION_URL,
      IOS_RETURN,
      { preferUniversalLinks: true },
    );
  });

  it('on Android waits for the app address the website page opens', async () => {
    jest.replaceProperty(Platform, 'OS', 'android');
    mockGarminConnectionFinishesWith('connected');

    await proceed();

    expect(mockOpenAuthSessionAsync).toHaveBeenCalledWith(
      AUTHORIZATION_URL,
      ANDROID_RETURN,
    );
  });

  it.each([
    ['iOS', 'ios', IOS_RETURN],
    ['Android', 'android', ANDROID_RETURN],
  ] as const)(
    'on %s finishes the connection with the state and the code the sign-in returned',
    async (_platform, os, returnAddress) => {
      jest.replaceProperty(Platform, 'OS', os);
      mockSignInReturnsTo(`${returnAddress}?code=${CODE}&state=${STATE}`);
      mockCompleteGarminConnection.mockResolvedValue({
        data: { result: 'connected' },
      });

      const { result } = await proceed();

      expect(mockCompleteGarminConnection).toHaveBeenCalledTimes(1);
      expect(mockCompleteGarminConnection.mock.calls[0]).toStrictEqual([
        { state: STATE, code: CODE },
      ]);
      expect(result.current.outcome).toBe('connected');
    },
  );

  it('finishes with the state alone when no code came back, as after a decline', async () => {
    mockSignInReturnsTo(`${IOS_RETURN}?error=access_denied&state=${STATE}`);
    mockCompleteGarminConnection.mockResolvedValue({
      data: { result: 'denied' },
    });

    const { result } = await proceed();

    expect(mockCompleteGarminConnection.mock.calls[0]).toStrictEqual([
      { state: STATE },
    ]);
    expect(result.current.outcome).toBe('denied');
  });

  it.each(['connected', 'denied', 'capReached'] as const)(
    'shows the %s outcome the backend finishes with',
    async outcome => {
      mockGarminConnectionFinishesWith(outcome);

      const { result } = await proceed();

      expect(result.current.outcome).toBe(outcome);
    },
  );

  it.each([
    ['an outcome it does not know', { result: 'error' }],
    ['no outcome', {}],
    ['nothing', null],
  ])(
    'shows an error when the backend finishes with %s',
    async (_case, data) => {
      mockSignInReturnsTo(`${IOS_RETURN}?code=${CODE}&state=${STATE}`);
      mockCompleteGarminConnection.mockResolvedValue({ data });

      const { result } = await proceed();

      expect(result.current.outcome).toBe('error');
      expect(mockReportError).toHaveBeenCalled();
    },
  );

  it.each([
    'unauthenticated',
    'permission-denied',
    'invalid-argument',
    'failed-precondition',
    'internal',
  ])(
    'shows an error and reports it when finishing fails with %s',
    async code => {
      mockSignInReturnsTo(`${IOS_RETURN}?code=${CODE}&state=${STATE}`);
      mockCompleteGarminConnection.mockRejectedValue(callableError(code));

      const { result } = await proceed();

      expect(result.current.outcome).toBe('error');
      expect(mockReportError).toHaveBeenCalled();
    },
  );

  it('shows an error without reporting it when finishing fails for a while', async () => {
    mockSignInReturnsTo(`${IOS_RETURN}?code=${CODE}&state=${STATE}`);
    mockCompleteGarminConnection.mockRejectedValue(
      callableError('unavailable'),
    );

    const { result } = await proceed();

    expect(result.current.outcome).toBe('error');
    expect(mockReportError).not.toHaveBeenCalled();
  });

  it.each([
    ['no state', `?code=${CODE}`],
    ['the state of another app', `?code=${CODE}&state=dev.${SECRET}`],
    ['two codes', `?code=${CODE}&code=${CODE}x&state=${STATE}`],
    ['a code with a broken escape', `?code=${CODE}%E0%A4%A&state=${STATE}`],
  ])(
    'shows an error, without finishing, when the return has %s, and reports no part of the address',
    async (_case, query) => {
      mockSignInReturnsTo(`${IOS_RETURN}${query}`);

      const { result } = await proceed();

      expect(result.current.outcome).toBe('error');
      expect(mockCompleteGarminConnection).not.toHaveBeenCalled();
      expect(mockReportError).toHaveBeenCalledWith(
        expect.any(GarminReturnUnreadableError),
      );
      expect(reportedText()).not.toContain(CODE);
      expect(reportedText()).not.toContain(SECRET);
    },
  );

  it('keeps the code out of the state the query client holds', async () => {
    mockGarminConnectionFinishesWith('connected');

    const { client } = await proceed();
    const [mutation] = client.getMutationCache().getAll();

    expect(mutation?.state.status).toBe('success');
    expect(JSON.stringify(mutation?.state)).not.toContain(CODE);
  });

  it('keeps the code out of a failed finish the query client holds', async () => {
    mockSignInReturnsTo(`${IOS_RETURN}?code=${CODE}&state=${STATE}`);
    mockCompleteGarminConnection.mockRejectedValue(callableError('internal'));

    const { client } = await proceed();
    const [mutation] = client.getMutationCache().getAll();

    expect(mutation?.state.status).toBe('error');
    expect(JSON.stringify(mutation?.state)).not.toContain(CODE);
    expect(reportedText()).not.toContain(CODE);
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

  it.each(['ios', 'android'] as const)(
    'on %s shows nothing and finishes nothing when the athlete closes the browser',
    async os => {
      jest.replaceProperty(Platform, 'OS', os);
      mockStartGarminConnection.mockResolvedValue({
        data: { authorizationUrl: AUTHORIZATION_URL },
      });
      mockOpenAuthSessionAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await proceed();

      expect(result.current.outcome).toBeNull();
      expect(mockStartGarminConnection).toHaveBeenCalledTimes(1);
      expect(mockCompleteGarminConnection).not.toHaveBeenCalled();
      expect(mockReportError).not.toHaveBeenCalled();
    },
  );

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
    mockGarminConnectionFinishesWith('denied');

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
    mockGarminConnectionFinishesWith('denied');

    const { result } = await proceed();

    expect(result.current.busy).toBe(false);
    expect(dispatchRemovesScreen('GO_BACK')).toBe(true);
  });
});
