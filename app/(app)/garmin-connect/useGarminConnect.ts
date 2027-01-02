import { Platform } from 'react-native';

import { useHealthDataConsent } from '@/hooks/useHealthDataConsent';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { functions } from '@/lib/firebase';
import {
  type GarminCompletion,
  type GarminConnectOutcome,
  type GarminReturn,
  type ReturnTo,
  garminReturnTo,
  readGarminReturn,
} from '@/lib/garminAuthSession';
import { getErrorCode } from '@/lib/getErrorCode';
import {
  GARMIN_ANDROID_REDIRECT_URI,
  GARMIN_REDIRECT_URI,
} from '@/lib/oauthRedirect';
import { useMutation } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { useNavigation } from 'expo-router';
import {
  type NavigationAction,
  usePreventRemove,
} from 'expo-router/react-navigation';
import * as WebBrowser from 'expo-web-browser';
import * as v from 'valibot';

const startResponseSchema = v.object({
  authorizationUrl: v.pipe(v.string(), v.url()),
});

const completeResponseSchema = v.object({
  result: v.picklist(['connected', 'denied', 'capReached']),
});

const USER_CAP_REACHED_CODE = 'resource-exhausted';

const GOING_BACK_ACTIONS = ['GO_BACK', 'POP'];

export interface GarminConnectFlow {
  loading: boolean;
  needsConsent: boolean;
  busy: boolean;
  outcome: GarminConnectOutcome | null;
  proceed: () => void;
}

function appReturnTo(): ReturnTo {
  const returnTo = garminReturnTo(Constants.expoConfig?.extra?.appEnv);

  if (returnTo === null) {
    throw new Error('The app environment names no app to return to.');
  }

  return returnTo;
}

async function requestAuthorizationUrl(
  returnTo: ReturnTo,
): Promise<string | null> {
  try {
    const { data } = await functions().httpsCallable('startGarminConnection')({
      returnTo,
    });

    return v.parse(startResponseSchema, data).authorizationUrl;
  } catch (error) {
    if (getErrorCode(error) === USER_CAP_REACHED_CODE) return null;

    throw error;
  }
}

function signInOnGarmin(authorizationUrl: string) {
  return Platform.OS === 'ios'
    ? WebBrowser.openAuthSessionAsync(authorizationUrl, GARMIN_REDIRECT_URI, {
        preferUniversalLinks: true,
      })
    : WebBrowser.openAuthSessionAsync(
        authorizationUrl,
        GARMIN_ANDROID_REDIRECT_URI,
      );
}

async function completeConnection(
  garminReturn: GarminReturn,
): Promise<GarminCompletion> {
  const { data } = await functions().httpsCallable('completeGarminConnection')(
    garminReturn,
  );

  return v.parse(completeResponseSchema, data).result;
}

async function connectGarmin(): Promise<GarminCompletion | null> {
  const returnTo = appReturnTo();
  const authorizationUrl = await requestAuthorizationUrl(returnTo);

  if (authorizationUrl === null) return 'capReached';

  const signIn = await signInOnGarmin(authorizationUrl);

  if (signIn.type !== 'success') return null;

  return completeConnection(readGarminReturn(signIn.url, returnTo));
}

export function useGarminConnect(): GarminConnectFlow {
  const navigation = useNavigation();
  const consent = useHealthDataConsent();
  const intervalsAuth = useIntervalsAuth();
  const connection = useMutation({ mutationFn: connectGarmin });
  const busy = intervalsAuth.connecting || connection.isPending;
  const needsConsent = !consent.hasCurrentRecord;

  function letThroughAnyRemovalButGoingBack(action: NavigationAction) {
    if (!GOING_BACK_ACTIONS.includes(action.type)) navigation.dispatch(action);
  }

  usePreventRemove(busy, ({ data }) =>
    letThroughAnyRemovalButGoingBack(data.action),
  );

  function proceed() {
    if (busy || consent.loading) return;

    if (needsConsent) {
      intervalsAuth.handleHealthDataConsentSwitch(true);
    } else {
      connection.mutate();
    }
  }

  return {
    loading: consent.loading,
    needsConsent,
    busy,
    outcome: connection.isError ? 'error' : (connection.data ?? null),
    proceed,
  };
}
