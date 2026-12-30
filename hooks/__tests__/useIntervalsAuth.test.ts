import { Alert, type AlertButton } from 'react-native';

import { useGarminConnection } from '../useGarminConnection';
import { useHealthDataConsentRecord } from '../useHealthDataConsentRecord';
import { useIntervalsAuth } from '../useIntervalsAuth';
import { useIntervalsConnection } from '../useIntervalsConnection';
import { useIntervalsRead } from '../useIntervalsRead';
import {
  HEALTH_DATA_CONSENT_VERSION,
  PRIVACY_POLICY_URL,
} from '@/constants/legal';
import { reportError } from '@/lib/errorReporting';
import { markCacheClearDueIfGarminSeen } from '@/lib/garminCacheClear';
import type { GarminConnection } from '@/lib/garminConnection';
import { setHealthDataConsentWithdrawn } from '@/lib/healthDataConsentWithdrawalStore';
import { IntervalsApiError } from '@/lib/intervalsApi';
import type { IntervalsCredentials } from '@/lib/intervalsQueries';
import {
  getNeedsReconnect,
  setNeedsReconnect,
} from '@/lib/intervalsReconnectStore';
import { toast } from '@/lib/toast';
import { renderHookWithClient } from '@/test-utils/queryClient';
import { settleQueries } from '@/test-utils/settle';
import { queryOptions, skipToken } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react-native';
import * as AuthSession from 'expo-auth-session';

const mockPromptAsync = jest.fn();
const mockHttpsCallable = jest.fn();
const mockSetDoc = jest.fn<
  Promise<void>,
  [data: Record<string, unknown>, options: { merge: boolean }]
>();
const mockDoc = jest.fn((_path: string) => ({ set: mockSetDoc }));

jest.mock('expo-auth-session', () => ({
  AuthRequest: jest.fn().mockImplementation(() => ({
    promptAsync: mockPromptAsync,
    codeVerifier: 'verifier-xyz',
  })),
  CodeChallengeMethod: { S256: 'S256' },
  ResponseType: { Code: 'code' },
}));

const mockOpenBrowserAsync = jest.fn();

jest.mock('expo-web-browser', () => ({
  maybeCompleteAuthSession: jest.fn(),
  openBrowserAsync: (url: string) => mockOpenBrowserAsync(url),
}));

jest.mock('react-i18next', () => ({
  useTranslation: (_ns?: string, options?: { keyPrefix?: string }) => ({
    t: (key: string) =>
      options?.keyPrefix ? `${options.keyPrefix}.${key}` : key,
  }),
}));

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ currentUser: { uid: 'user-1' } }),
  firestore: () => ({ doc: mockDoc }),
  functions: () => ({ httpsCallable: mockHttpsCallable }),
}));

jest.mock('@/lib/garminCacheClear', () => ({
  markCacheClearDueIfGarminSeen: jest.fn(),
}));

const mockMarkCacheClearDue = jest.mocked(markCacheClearDueIfGarminSeen);

jest.mock('@/lib/toast', () => ({
  toast: { success: jest.fn(), warning: jest.fn(), error: jest.fn() },
}));

jest.mock('../useIntervalsConnection', () => ({
  useIntervalsConnection: jest.fn(() => ({ isConnected: true })),
}));

jest.mock('../useHealthDataConsentRecord', () => ({
  useHealthDataConsentRecord: jest.fn(),
}));

jest.mock('../useGarminConnection', () => ({
  useGarminConnection: jest.fn(),
}));

const INTERVALS_KEY = ['intervals', 'athlete-1', 'upcoming', '2026-10-11'];
const ATHLETE_SETTINGS_KEY = ['intervals', 'athlete-1', 'athleteSettings'];
const WELLNESS_KEY = ['intervals', 'athlete-1', 'wellness', '2026-10-11'];
const FITNESS_KEY = ['intervals', 'athlete-1', 'fitness', '2026-10-11'];
const WEIGHT_KEY = ['intervals', 'athlete-1', 'weight', '2026-10-11'];
const WELLNESS_DETAILS_KEY = [
  'intervals',
  'athlete-1',
  'wellnessDetails',
  '2026-10-11',
];
const ACTIVITY_DETAILS_KEY = [
  'intervals',
  'athlete-1',
  'activity',
  'i42',
  { withHeartRate: true },
];
const WORKOUT_DETAILS_KEY = [
  'intervals',
  'athlete-1',
  'workout',
  7,
  { withHeartRate: true },
];
const ROUTE_KEY = ['intervals', 'athlete-1', 'route', 'i42'];
const GARMIN_STREAMS_KEY = ['garmin', 'user-1', 'streams', '25085818414'];

const GARMIN_CONNECTED: GarminConnection = {
  status: 'connected',
  connectedOn: '2026-12-20',
  partialPermissions: false,
};

function renderAuth() {
  return renderHookWithClient(() => useIntervalsAuth());
}

const mockReadWellness = jest.fn<Promise<number[]>, [accessToken: string]>();

function wellnessQueryOptions(credentials: IntervalsCredentials | null) {
  return queryOptions({
    queryKey: WELLNESS_KEY,
    queryFn: credentials
      ? () => mockReadWellness(credentials.accessToken)
      : skipToken,
  });
}

function renderAuthWithWellness() {
  return renderHookWithClient(() => ({
    auth: useIntervalsAuth(),
    wellness: useIntervalsRead({
      queryOptions: wellnessQueryOptions,
      args: [],
      readsHealthData: true,
    }),
  }));
}

async function confirmDisconnect(
  result: Awaited<ReturnType<typeof renderAuth>>['result'],
) {
  mockAlert.mockClear();

  await act(() => {
    result.current.handleDisconnect();
  });

  const buttons = alertButtons();

  await act(async () => {
    await buttons[1].onPress?.();
  });

  await waitFor(() => expect(result.current.disconnecting).toBe(false));
}

const mockToast = jest.mocked(toast);
const mockReportError = jest.mocked(reportError);
const mockUseIntervalsConnection = jest.mocked(useIntervalsConnection);
const mockUseHealthDataConsentRecord = jest.mocked(useHealthDataConsentRecord);
const mockUseGarminConnection = jest.mocked(useGarminConnection);
const mockAlert = jest.spyOn(Alert, 'alert').mockImplementation(() => {});

function mockGivenConsent() {
  mockUseIntervalsConnection.mockReturnValue({
    isConnected: true,
    athleteName: null,
    athleteId: 'athlete-1',
    accessToken: 'token-1',
    scope: 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:READ',
    loading: false,
  });
  mockUseHealthDataConsentRecord.mockReturnValue({
    loading: false,
    record: { consentVersion: HEALTH_DATA_CONSENT_VERSION },
  });
}

async function turnConsentOff(
  handleHealthDataConsentSwitch: (on: boolean) => void,
) {
  mockAlert.mockClear();

  await act(() => {
    handleHealthDataConsentSwitch(false);
  });

  const proceed = alertButtons().find(({ style }) => style !== 'cancel');

  await act(async () => {
    await proceed?.onPress?.();
  });
}

function alertButtons(): AlertButton[] {
  const buttons = mockAlert.mock.calls[0][2];

  if (!buttons) throw new Error('The alert was shown without buttons.');

  return buttons;
}

describe('useIntervalsAuth', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIntervalsConnection.mockReturnValue({
      isConnected: true,
      athleteName: null,
      athleteId: 'athlete-1',
      accessToken: 'token-1',
      scope: null,
      loading: false,
    });
    mockUseHealthDataConsentRecord.mockReturnValue({
      loading: false,
      record: null,
    });
    mockUseGarminConnection.mockReturnValue({ status: 'notConnected' });
    mockSetDoc.mockResolvedValue(undefined);
    setNeedsReconnect(false);
    setHealthDataConsentWithdrawn(false);
  });

  describe('handleConnect', () => {
    it('asks a new connection for the connection scopes only, as one comma-separated item, since expo-auth-session joins items with spaces and Intervals.icu wants commas', async () => {
      mockPromptAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          scopes: ['ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ'],
        }),
      );
    });

    it('lets the auth session finish on an HTTPS redirect', async () => {
      mockPromptAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(mockPromptAsync).toHaveBeenCalledWith(expect.anything(), {
        preferUniversalLinks: true,
      });
    });

    it('asks for Wellness write access too and keeps the consent when reconnecting with a current consent record, so a reconnect after a 401 keeps Wellness and entering Weight', async () => {
      const mockExchange = jest.fn().mockResolvedValue({ data: {} });

      mockHttpsCallable.mockReturnValue(mockExchange);
      mockUseHealthDataConsentRecord.mockReturnValue({
        loading: false,
        record: { consentVersion: HEALTH_DATA_CONSENT_VERSION },
      });
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          scopes: ['ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE'],
        }),
      );
      expect(mockExchange).toHaveBeenCalledWith(
        expect.objectContaining({
          healthData: {
            action: 'keep',
            consentVersion: HEALTH_DATA_CONSENT_VERSION,
          },
        }),
      );
    });

    it('authorizes with PKCE over S256, so an app that intercepts the redirect cannot redeem the code', async () => {
      mockPromptAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
        expect.objectContaining({ usePKCE: true, codeChallengeMethod: 'S256' }),
      );
    });

    it('exchanges the code together with the PKCE code verifier, keeping the consent, on a successful authorization', async () => {
      const mockExchange = jest.fn().mockResolvedValue({ data: {} });

      mockHttpsCallable.mockReturnValue(mockExchange);
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(mockHttpsCallable).toHaveBeenCalledWith('exchangeIntervalsToken');
      expect(mockExchange).toHaveBeenCalledWith({
        code: 'auth-code',
        codeVerifier: 'verifier-xyz',
        healthData: {
          action: 'keep',
          consentVersion: HEALTH_DATA_CONSENT_VERSION,
        },
      });
      expect(result.current.connecting).toBe(false);
    });

    it('clears the needs-reconnect flag on a successful authorization', async () => {
      setNeedsReconnect(true);

      const mockExchange = jest.fn().mockResolvedValue({ data: {} });

      mockHttpsCallable.mockReturnValue(mockExchange);
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(getNeedsReconnect()).toBe(false);
    });

    it("invalidates the athlete's Intervals data on a successful authorization, settings included, which never go stale on their own", async () => {
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });
      const { result, client } = await renderAuth();

      client.setQueryData(INTERVALS_KEY, []);
      client.setQueryData(ATHLETE_SETTINGS_KEY, {});

      await act(async () => {
        result.current.handleConnect();
      });

      expect(client.getQueryState(INTERVALS_KEY)?.isInvalidated).toBe(true);
      expect(client.getQueryState(ATHLETE_SETTINGS_KEY)?.isInvalidated).toBe(
        true,
      );
    });

    it('invalidates Intervals data under any athlete id, since the new connection may not carry one yet', async () => {
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });
      const { result, client } = await renderAuth();
      const otherAthleteKey = ['intervals', 'athlete-2', 'athleteSettings'];

      client.setQueryData(otherAthleteKey, {});

      await act(async () => {
        result.current.handleConnect();
      });

      expect(client.getQueryState(otherAthleteKey)?.isInvalidated).toBe(true);
    });

    it('re-enables the gated Intervals queries before invalidating them, so they refetch under the new consent', async () => {
      setNeedsReconnect(true);
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });
      const { result, client } = await renderAuth();
      const needsReconnectAtInvalidation: boolean[] = [];

      client.setQueryData(INTERVALS_KEY, []);
      client.getQueryCache().subscribe(event => {
        if (event.type === 'updated' && event.action.type === 'invalidate') {
          needsReconnectAtInvalidation.push(getNeedsReconnect());
        }
      });

      await act(async () => {
        result.current.handleConnect();
      });

      await waitFor(() =>
        expect(needsReconnectAtInvalidation).toEqual([false]),
      );
    });

    it('shows a success toast once the exchange succeeds', async () => {
      setNeedsReconnect(true);
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(mockToast.success).toHaveBeenCalledTimes(1);
      expect(mockToast.success).toHaveBeenCalledWith('intervals.connected');
      expect(getNeedsReconnect()).toBe(false);
      expect(mockToast.error).not.toHaveBeenCalled();
    });

    it('shows an error toast when the Cloud Function exchange fails', async () => {
      const mockExchange = jest.fn().mockRejectedValue(new Error('boom'));

      mockHttpsCallable.mockReturnValue(mockExchange);
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith(
          'intervals.errors.exchangeFailed',
        ),
      );
      expect(mockToast.error).toHaveBeenCalledTimes(1);
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(result.current.connecting).toBe(false);
    });

    it('skips the exchange and shows no toast when the prompt is dismissed', async () => {
      mockPromptAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(mockHttpsCallable).not.toHaveBeenCalled();
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(mockToast.error).not.toHaveBeenCalled();
      expect(result.current.connecting).toBe(false);
    });

    it('skips the exchange and shows no toast when the user denies access', async () => {
      mockPromptAsync.mockResolvedValue({
        type: 'error',
        params: { error: 'access_denied' },
        error: { code: 'access_denied' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      expect(mockHttpsCallable).not.toHaveBeenCalled();
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(mockToast.error).not.toHaveBeenCalled();
      expect(result.current.connecting).toBe(false);
    });

    it('reports a failed exchange to Sentry', async () => {
      const failure = new Error('boom');

      mockHttpsCallable.mockReturnValue(jest.fn().mockRejectedValue(failure));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleConnect();
      });

      await waitFor(() => expect(result.current.connecting).toBe(false));
      expect(mockReportError).toHaveBeenCalledTimes(1);
      expect(mockReportError).toHaveBeenCalledWith(failure);
    });

    it.each(['cancel', 'dismiss'])(
      "doesn't report a consent window the athlete closed with %s",
      async type => {
        mockPromptAsync.mockResolvedValue({ type });

        const { result } = await renderAuth();

        await act(async () => {
          result.current.handleConnect();
        });

        expect(result.current.connecting).toBe(false);
        expect(mockReportError).not.toHaveBeenCalled();
      },
    );
  });

  describe('handleGrantHealthDataConsent', () => {
    it('authorizes again with Wellness write access and grants the consent to the current version with the age statement', async () => {
      const mockExchange = jest.fn().mockResolvedValue({ data: {} });

      mockHttpsCallable.mockReturnValue(mockExchange);
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleGrantHealthDataConsent();
      });

      expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          scopes: ['ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE'],
          usePKCE: true,
        }),
      );
      expect(mockHttpsCallable).toHaveBeenCalledWith('exchangeIntervalsToken');
      expect(mockExchange).toHaveBeenCalledWith({
        code: 'auth-code',
        codeVerifier: 'verifier-xyz',
        healthData: {
          action: 'grant',
          consentVersion: HEALTH_DATA_CONSENT_VERSION,
          ageConfirmed: true,
        },
      });
    });

    it("refetches the athlete's Intervals data once the grant succeeds, so Wellness shows on return", async () => {
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });
      const { result, client } = await renderAuth();

      client.setQueryData(INTERVALS_KEY, []);

      await act(async () => {
        result.current.handleGrantHealthDataConsent();
      });

      expect(client.getQueryState(INTERVALS_KEY)?.isInvalidated).toBe(true);
    });

    it('tells the athlete the consent was not given when they unticked Wellness on the Intervals.icu page', async () => {
      mockHttpsCallable.mockReturnValue(
        jest.fn().mockResolvedValue({
          data: {
            athleteId: 'athlete-1',
            athleteName: 'Jane Rider',
            healthDataConsentGiven: false,
          },
        }),
      );
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleGrantHealthDataConsent();
      });

      await waitFor(() =>
        expect(mockToast.warning).toHaveBeenCalledWith(
          'intervals.healthDataConsentNotGiven',
        ),
      );
      expect(mockToast.success).not.toHaveBeenCalled();
    });

    it('says Intervals.icu connected once the grant comes back with Wellness access', async () => {
      mockHttpsCallable.mockReturnValue(
        jest.fn().mockResolvedValue({
          data: {
            athleteId: 'athlete-1',
            athleteName: 'Jane Rider',
            healthDataConsentGiven: true,
          },
        }),
      );
      mockPromptAsync.mockResolvedValue({
        type: 'success',
        params: { code: 'auth-code' },
      });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleGrantHealthDataConsent();
      });

      await waitFor(() =>
        expect(mockToast.success).toHaveBeenCalledWith('intervals.connected'),
      );
      expect(mockToast.warning).not.toHaveBeenCalled();
    });

    it('grants nothing when the athlete cancels on the Intervals.icu page', async () => {
      mockPromptAsync.mockResolvedValue({ type: 'cancel' });

      const { result } = await renderAuth();

      await act(async () => {
        result.current.handleGrantHealthDataConsent();
      });

      expect(mockHttpsCallable).not.toHaveBeenCalled();
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(result.current.connecting).toBe(false);
    });
  });

  describe('handleHealthDataConsentSwitch', () => {
    describe('turned on', () => {
      it('names saving the Weight the athlete enters to Intervals.icu in the consent dialog, after what BH Cycling reads', async () => {
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentPrompt.title',
          expect.stringMatching(
            /healthDataConsentPrompt\.whatWeRead\n\n.*healthDataConsentPrompt\.whatWeSave/,
          ),
          expect.any(Array),
        );
      });

      it('names storing Garmin data in the consent dialog, after what stays off the servers and before how to withdraw', async () => {
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentPrompt.title',
          expect.stringMatching(
            /healthDataConsentPrompt\.notStored\n\n.*healthDataConsentPrompt\.garminStored\n\n.*healthDataConsentPrompt\.withdraw$/,
          ),
          expect.any(Array),
        );
      });

      it('asks for the consent with the age statement first, and grants it with Wellness write access once the athlete agrees', async () => {
        const mockExchange = jest.fn().mockResolvedValue({ data: {} });

        mockHttpsCallable.mockReturnValue(mockExchange);
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });

        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentPrompt.title',
          expect.stringContaining(
            'intervals.healthDataConsentPrompt.whatWeRead',
          ),
          expect.any(Array),
        );
        expect(AuthSession.AuthRequest).not.toHaveBeenCalled();

        const agree = alertButtons().find(
          ({ text }) => text === 'intervals.healthDataConsentSwitch.agree',
        );

        await act(async () => {
          await agree?.onPress?.();
        });

        expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
          expect.objectContaining({
            scopes: [
              'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE',
            ],
          }),
        );
        expect(mockExchange).toHaveBeenCalledWith({
          code: 'auth-code',
          codeVerifier: 'verifier-xyz',
          healthData: {
            action: 'grant',
            consentVersion: HEALTH_DATA_CONSENT_VERSION,
            ageConfirmed: true,
          },
        });
      });

      it('asks for the consent again once the athlete comes back from the privacy policy, so agreeing then still grants it', async () => {
        const mockExchange = jest.fn().mockResolvedValue({ data: {} });

        mockHttpsCallable.mockReturnValue(mockExchange);
        mockOpenBrowserAsync.mockResolvedValue({ type: 'cancel' });
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });

        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        const privacyPolicy = alertButtons().find(
          ({ text }) =>
            text === 'intervals.healthDataConsentPrompt.privacyPolicy',
        );

        mockAlert.mockClear();

        await act(async () => {
          await privacyPolicy?.onPress?.();
        });

        expect(mockOpenBrowserAsync).toHaveBeenCalledWith(PRIVACY_POLICY_URL);
        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentPrompt.title',
          expect.any(String),
          expect.any(Array),
        );

        const agree = alertButtons().find(
          ({ text }) => text === 'intervals.healthDataConsentSwitch.agree',
        );

        await act(async () => {
          await agree?.onPress?.();
        });

        expect(mockExchange).toHaveBeenCalledWith(
          expect.objectContaining({
            healthData: expect.objectContaining({ action: 'grant' }),
          }),
        );
      });

      it('asks for the consent again even when the privacy policy fails to open', async () => {
        mockOpenBrowserAsync.mockRejectedValue(new Error('no browser'));

        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        const privacyPolicy = alertButtons().find(
          ({ text }) =>
            text === 'intervals.healthDataConsentPrompt.privacyPolicy',
        );

        mockAlert.mockClear();

        await act(async () => {
          await privacyPolicy?.onPress?.();
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentPrompt.title',
          expect.any(String),
          expect.any(Array),
        );
      });

      it('grants nothing when the athlete cancels the consent dialog', async () => {
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        const cancel = alertButtons().find(({ style }) => style === 'cancel');

        expect(cancel?.onPress).toBeUndefined();
        expect(AuthSession.AuthRequest).not.toHaveBeenCalled();
      });

      it('only authorizes again, keeping the consent, when a current consent lacks Wellness access on Intervals.icu', async () => {
        const mockExchange = jest.fn().mockResolvedValue({ data: {} });

        mockHttpsCallable.mockReturnValue(mockExchange);
        mockGivenConsent();
        mockUseIntervalsConnection.mockReturnValue({
          isConnected: true,
          athleteName: null,
          athleteId: 'athlete-1',
          accessToken: 'token-1',
          scope: 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ',
          loading: false,
        });
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });

        const { result } = await renderAuth();

        await act(async () => {
          result.current.handleHealthDataConsentSwitch(true);
        });

        expect(mockAlert).not.toHaveBeenCalled();
        expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
          expect.objectContaining({
            scopes: [
              'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ,WELLNESS:WRITE',
            ],
          }),
        );
        expect(mockExchange).toHaveBeenCalledWith(
          expect.objectContaining({
            healthData: {
              action: 'keep',
              consentVersion: HEALTH_DATA_CONSENT_VERSION,
            },
          }),
        );
      });
    });

    describe('turned off', () => {
      it('explains the Intervals.icu page and waits for the athlete to continue before authorizing again', async () => {
        mockGivenConsent();
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(false);
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentSwitch.withdrawTitle',
          'intervals.healthDataConsentSwitch.withdrawBody',
          [
            {
              text: 'intervals.healthDataConsentSwitch.cancel',
              style: 'cancel',
            },
            {
              text: 'intervals.healthDataConsentSwitch.continue',
              onPress: expect.any(Function),
            },
          ],
        );
        expect(AuthSession.AuthRequest).not.toHaveBeenCalled();
      });

      it('warns that withdrawing also ends the Garmin Connection and deletes its data for good, while Garmin is connected', async () => {
        mockGivenConsent();
        mockUseGarminConnection.mockReturnValue(GARMIN_CONNECTED);
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(false);
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.healthDataConsentSwitch.withdrawTitle',
          'intervals.healthDataConsentSwitch.withdrawBodyWithGarmin',
          expect.any(Array),
        );
      });

      it.each<GarminConnection>([
        { status: 'notConnected' },
        { status: 'endedInGarmin' },
      ])(
        'says nothing about Garmin when the withdraw would end no Garmin Connection: $status',
        async garmin => {
          mockGivenConsent();
          mockUseGarminConnection.mockReturnValue(garmin);
          const { result } = await renderAuth();

          await act(() => {
            result.current.handleHealthDataConsentSwitch(false);
          });

          expect(mockAlert).toHaveBeenCalledWith(
            'intervals.healthDataConsentSwitch.withdrawTitle',
            'intervals.healthDataConsentSwitch.withdrawBody',
            expect.any(Array),
          );
        },
      );

      it('asks nothing and withdraws nothing until it knows whether Garmin is connected, so the Garmin warning is never skipped', async () => {
        mockGivenConsent();
        mockUseGarminConnection.mockReturnValue({ status: 'loading' });
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(false);
        });

        expect(mockAlert).not.toHaveBeenCalled();
        expect(mockPromptAsync).not.toHaveBeenCalled();
      });

      it('withdraws nothing when the athlete cancels the dialog, so the consent stays', async () => {
        mockGivenConsent();
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleHealthDataConsentSwitch(false);
        });

        const cancel = alertButtons().find(({ style }) => style === 'cancel');

        expect(cancel?.onPress).toBeUndefined();
        expect(mockPromptAsync).not.toHaveBeenCalled();
        expect(mockHttpsCallable).not.toHaveBeenCalled();
        expect(result.current.healthDataConsentGiven).toBe(true);
        expect(mockSetDoc).not.toHaveBeenCalled();
      });

      it('authorizes again without Wellness access and withdraws the consent', async () => {
        const mockExchange = jest.fn().mockResolvedValue({ data: {} });

        mockHttpsCallable.mockReturnValue(mockExchange);
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });

        const { result } = await renderAuth();

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        expect(AuthSession.AuthRequest).toHaveBeenCalledWith(
          expect.objectContaining({
            scopes: ['ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ'],
            usePKCE: true,
          }),
        );
        expect(mockExchange).toHaveBeenCalledWith({
          code: 'auth-code',
          codeVerifier: 'verifier-xyz',
          healthData: { action: 'withdraw' },
        });
      });

      it('drops the cached Activity and Workout Details, which may hold heart rate, once the withdraw succeeds, and keeps the Route', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(ACTIVITY_DETAILS_KEY, {
          isWithheldActivity: true,
          source: 'strava',
          startTime: '16:42',
        });
        client.setQueryData(WORKOUT_DETAILS_KEY, {});
        client.setQueryData(ROUTE_KEY, null);

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(client.getQueryData(ACTIVITY_DETAILS_KEY)).toBeUndefined(),
        );
        expect(client.getQueryData(WORKOUT_DETAILS_KEY)).toBeUndefined();
        expect(client.getQueryState(ROUTE_KEY)).toBeDefined();
      });

      it('drops the cached Wellness, its history, Fitness and Weight once the withdraw succeeds, and keeps the rest of the Intervals data', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(INTERVALS_KEY, []);
        client.setQueryData(WELLNESS_KEY, { fitness: null, wellness: [] });
        client.setQueryData(FITNESS_KEY, []);
        client.setQueryData(WEIGHT_KEY, []);
        client.setQueryData(WELLNESS_DETAILS_KEY, []);

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(client.getQueryData(WELLNESS_KEY)).toBeUndefined(),
        );
        expect(client.getQueryData(FITNESS_KEY)).toBeUndefined();
        expect(client.getQueryData(WEIGHT_KEY)).toBeUndefined();
        expect(client.getQueryData(WELLNESS_DETAILS_KEY)).toBeUndefined();
        expect(client.getQueryData(INTERVALS_KEY)).toEqual([]);
      });

      it('keeps no Garmin data in memory once the withdraw succeeds, and leaves ending the Garmin Connection to the backend, which follows the dropped consent record', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockUseGarminConnection.mockReturnValue(GARMIN_CONNECTED);
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(GARMIN_STREAMS_KEY, []);

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(client.getQueryState(GARMIN_STREAMS_KEY)).toBeUndefined(),
        );
        expect(mockHttpsCallable).not.toHaveBeenCalledWith('disconnectGarmin');
      });

      it('makes the Firestore cache clear due at the next launch once the withdraw succeeds', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockUseGarminConnection.mockReturnValue(GARMIN_CONNECTED);
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result } = await renderAuth();

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() => expect(mockMarkCacheClearDue).toHaveBeenCalled());
      });

      it('asks for the consent at once once the withdraw succeeds, before Firestore drops the consent record, rather than asking to authorize again', async () => {
        mockHttpsCallable.mockReturnValue(
          jest.fn().mockResolvedValue({
            data: { healthDataConsentGiven: false },
          }),
        );
        mockGivenConsent();
        mockReadWellness.mockResolvedValue([42]);
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result } = await renderAuthWithWellness();

        await settleQueries();
        expect(mockReadWellness).toHaveBeenCalledTimes(1);
        mockReadWellness.mockRejectedValue(new IntervalsApiError(403));

        await turnConsentOff(result.current.auth.handleHealthDataConsentSwitch);
        await settleQueries();

        expect(result.current.wellness.healthDataConsentPrompt).toBe(
          'needsConsent',
        );
        expect(result.current.auth.healthDataConsentGiven).toBe(false);
        expect(mockReadWellness).toHaveBeenCalledTimes(1);
      });

      it('asks for the consent, not to authorize again, when the new scope reaches the device before the dropped consent record does', async () => {
        mockHttpsCallable.mockReturnValue(
          jest.fn().mockResolvedValue({
            data: { healthDataConsentGiven: false },
          }),
        );
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, rerender } = await renderAuthWithWellness();

        await turnConsentOff(result.current.auth.handleHealthDataConsentSwitch);
        mockUseIntervalsConnection.mockReturnValue({
          isConnected: true,
          athleteName: null,
          athleteId: 'athlete-1',
          accessToken: 'token-1',
          scope: 'ACTIVITY:READ,CALENDAR:READ,SETTINGS:READ',
          loading: false,
        });
        await rerender({});

        expect(result.current.wellness.healthDataConsentPrompt).toBe(
          'needsConsent',
        );
      });

      it('reads Wellness again once the athlete gives the consent after withdrawing it', async () => {
        mockGivenConsent();
        mockReadWellness.mockResolvedValue([42]);
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        mockHttpsCallable.mockReturnValue(
          jest.fn().mockResolvedValue({
            data: { healthDataConsentGiven: false },
          }),
        );
        const { result } = await renderAuthWithWellness();

        await turnConsentOff(result.current.auth.handleHealthDataConsentSwitch);
        await settleQueries();

        mockHttpsCallable.mockReturnValue(
          jest.fn().mockResolvedValue({
            data: { healthDataConsentGiven: true },
          }),
        );

        await act(async () => {
          result.current.auth.handleGrantHealthDataConsent();
        });

        await waitFor(() =>
          expect(result.current.auth.healthDataConsentGiven).toBe(true),
        );
        expect(result.current.wellness.healthDataConsentPrompt).toBeNull();
      });

      it("stores the current consent version as declined in the athlete's preferences once the withdraw succeeds, so Home doesn't ask for what the athlete just refused", async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result } = await renderAuth();

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(mockSetDoc).toHaveBeenCalledWith(
            { declinedHealthDataConsentVersion: HEALTH_DATA_CONSENT_VERSION },
            { merge: true },
          ),
        );
        expect(mockDoc).toHaveBeenCalledWith(
          'users/user-1/preferences/features',
        );
      });

      it('finishes the withdraw without waiting for Firestore to confirm the refusal, since that waits for the server and never comes offline', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockSetDoc.mockReturnValue(new Promise(() => {}));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(INTERVALS_KEY, []);
        client.setQueryData(WELLNESS_KEY, { fitness: null, wellness: [] });

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(mockToast.success).toHaveBeenCalledWith(
            'intervals.healthDataConsentSwitch.withdrawn',
          ),
        );
        expect(client.getQueryData(WELLNESS_KEY)).toBeUndefined();
        expect(client.getQueryState(INTERVALS_KEY)?.isInvalidated).toBe(true);
        expect(result.current.healthDataConsentGiven).toBe(false);
        await waitFor(() => expect(result.current.connecting).toBe(false));
      });

      it('keeps the withdraw and shows no error when storing the refusal fails, so Home asks for the consent again', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockSetDoc.mockRejectedValue(new Error('permission-denied'));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(WELLNESS_KEY, { fitness: null, wellness: [] });

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(mockToast.success).toHaveBeenCalledWith(
            'intervals.healthDataConsentSwitch.withdrawn',
          ),
        );
        expect(mockToast.error).not.toHaveBeenCalled();
        expect(mockReportError).not.toHaveBeenCalled();
        expect(client.getQueryData(WELLNESS_KEY)).toBeUndefined();
        expect(result.current.healthDataConsentGiven).toBe(false);
      });

      it('says the consent was withdrawn once the withdraw succeeds, not that Intervals.icu connected', async () => {
        mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result } = await renderAuth();

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(mockToast.success).toHaveBeenCalledWith(
            'intervals.healthDataConsentSwitch.withdrawn',
          ),
        );
        expect(mockToast.success).toHaveBeenCalledTimes(1);
      });

      it('changes nothing when the athlete cancels on the Intervals.icu page, so the consent and its data stay', async () => {
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({ type: 'cancel' });
        const { result, client } = await renderAuth();

        client.setQueryData(WELLNESS_KEY, { fitness: null, wellness: [] });
        client.setQueryData(FITNESS_KEY, []);
        client.setQueryData(GARMIN_STREAMS_KEY, []);

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        expect(mockHttpsCallable).not.toHaveBeenCalled();
        expect(client.getQueryData(GARMIN_STREAMS_KEY)).toEqual([]);
        expect(client.getQueryData(WELLNESS_KEY)).toEqual({
          fitness: null,
          wellness: [],
        });
        expect(client.getQueryData(FITNESS_KEY)).toEqual([]);
        expect(client.getQueryState(WELLNESS_KEY)?.isInvalidated).toBe(false);
        expect(mockToast.success).not.toHaveBeenCalled();
        expect(result.current.healthDataConsentGiven).toBe(true);
        expect(mockSetDoc).not.toHaveBeenCalled();
      });

      it('stores no refusal when the withdraw fails, so the consent and its data stay', async () => {
        mockHttpsCallable.mockReturnValue(
          jest.fn().mockRejectedValue(new Error('boom')),
        );
        mockGivenConsent();
        mockPromptAsync.mockResolvedValue({
          type: 'success',
          params: { code: 'auth-code' },
        });
        const { result, client } = await renderAuth();

        client.setQueryData(WELLNESS_KEY, { fitness: null, wellness: [] });

        await turnConsentOff(result.current.handleHealthDataConsentSwitch);

        await waitFor(() =>
          expect(mockToast.error).toHaveBeenCalledWith(
            'intervals.errors.exchangeFailed',
          ),
        );
        expect(mockSetDoc).not.toHaveBeenCalled();
        expect(client.getQueryData(WELLNESS_KEY)).toEqual({
          fitness: null,
          wellness: [],
        });
        expect(result.current.healthDataConsentGiven).toBe(true);
      });
    });
  });

  describe('handleDisconnect', () => {
    it('shows a confirmation dialog and disconnects on confirm', async () => {
      const mockDisconnect = jest.fn().mockResolvedValue({ data: {} });

      mockHttpsCallable.mockReturnValue(mockDisconnect);

      const { result } = await renderAuth();

      await act(() => {
        result.current.handleDisconnect();
      });

      expect(mockAlert).toHaveBeenCalledTimes(1);

      const buttons = alertButtons();
      const confirmButton = buttons[1];

      await act(async () => {
        await confirmButton.onPress?.();
      });

      await waitFor(() => expect(mockDisconnect).toHaveBeenCalled());
      expect(mockHttpsCallable).toHaveBeenCalledWith('disconnectIntervals');
    });

    it('makes the Firestore cache clear due at the next launch once the disconnect succeeds', async () => {
      mockHttpsCallable.mockReturnValue(
        jest.fn().mockResolvedValue({ data: {} }),
      );

      const { result } = await renderAuth();

      await act(() => {
        result.current.handleDisconnect();
      });
      await act(async () => {
        await alertButtons()[1].onPress?.();
      });

      await waitFor(() => expect(mockMarkCacheClearDue).toHaveBeenCalled());
    });

    it('asks nothing and disconnects nothing until it knows whether Garmin is connected, so the Garmin warning is never skipped', async () => {
      mockUseGarminConnection.mockReturnValue({ status: 'loading' });
      const { result } = await renderAuth();

      await act(() => {
        result.current.handleDisconnect();
      });

      expect(mockAlert).not.toHaveBeenCalled();
      expect(mockHttpsCallable).not.toHaveBeenCalled();
    });

    it('warns that disconnecting also ends the Garmin Connection and deletes its data for good, while Garmin is connected', async () => {
      mockUseGarminConnection.mockReturnValue(GARMIN_CONNECTED);
      const { result } = await renderAuth();

      await act(() => {
        result.current.handleDisconnect();
      });

      expect(mockAlert).toHaveBeenCalledWith(
        'intervals.disconnectConfirmTitle',
        'intervals.disconnectConfirmBodyWithGarmin',
        expect.any(Array),
      );
    });

    it.each<GarminConnection>([
      { status: 'notConnected' },
      { status: 'endedInGarmin' },
    ])(
      'says nothing about Garmin when the disconnect would end no Garmin Connection: $status',
      async garmin => {
        mockUseGarminConnection.mockReturnValue(garmin);
        const { result } = await renderAuth();

        await act(() => {
          result.current.handleDisconnect();
        });

        expect(mockAlert).toHaveBeenCalledWith(
          'intervals.disconnectConfirmTitle',
          'intervals.disconnectConfirmBody',
          expect.any(Array),
        );
      },
    );

    it('drops the cached Intervals data and shows no toast once the disconnect succeeds, so reconnecting the same athlete shows none of it', async () => {
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      const { result, client } = await renderAuth();

      client.setQueryData(INTERVALS_KEY, []);

      await confirmDisconnect(result);

      await waitFor(() =>
        expect(client.getQueryData(INTERVALS_KEY)).toBeUndefined(),
      );
      expect(mockToast.success).not.toHaveBeenCalled();
      expect(mockToast.error).not.toHaveBeenCalled();
    });

    it('keeps no Garmin data in memory once the disconnect succeeds, and leaves ending the Garmin Connection to the backend, which follows the dropped consent record', async () => {
      mockHttpsCallable.mockReturnValue(jest.fn().mockResolvedValue({}));
      mockUseGarminConnection.mockReturnValue(GARMIN_CONNECTED);
      const { result, client } = await renderAuth();

      client.setQueryData(GARMIN_STREAMS_KEY, []);

      await confirmDisconnect(result);

      await waitFor(() =>
        expect(client.getQueryState(GARMIN_STREAMS_KEY)).toBeUndefined(),
      );
      expect(mockHttpsCallable).not.toHaveBeenCalledWith('disconnectGarmin');
    });

    it('shows an error toast and keeps the cached Intervals and Garmin data when the disconnect fails', async () => {
      mockHttpsCallable.mockReturnValue(
        jest.fn().mockRejectedValue(new Error('boom')),
      );
      const { result, client } = await renderAuth();

      client.setQueryData(INTERVALS_KEY, []);
      client.setQueryData(GARMIN_STREAMS_KEY, []);

      await confirmDisconnect(result);

      await waitFor(() =>
        expect(mockToast.error).toHaveBeenCalledWith(
          'intervals.errors.disconnectFailed',
        ),
      );
      expect(mockToast.error).toHaveBeenCalledTimes(1);
      expect(client.getQueryData(INTERVALS_KEY)).toEqual([]);
      expect(client.getQueryData(GARMIN_STREAMS_KEY)).toEqual([]);
    });

    it('does nothing when the user cancels the confirmation', async () => {
      const { result } = await renderAuth();

      await act(() => {
        result.current.handleDisconnect();
      });

      const buttons = alertButtons();
      const cancelButton = buttons[0];

      expect(cancelButton.onPress).toBeUndefined();
      expect(mockHttpsCallable).not.toHaveBeenCalled();
    });
  });
});
