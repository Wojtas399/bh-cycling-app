import { useHealthDataConsent } from '@/hooks/useHealthDataConsent';
import { useIntervalsAuth } from '@/hooks/useIntervalsAuth';
import { functions } from '@/lib/firebase';
import {
  type GarminAuthSessionOutcome,
  type GarminConnectOutcome,
  garminAuthSessionOutcome,
} from '@/lib/garminAuthSession';
import { getErrorCode } from '@/lib/getErrorCode';
import { GARMIN_REDIRECT_URI } from '@/lib/oauthRedirect';
import { useMutation } from '@tanstack/react-query';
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

const USER_CAP_REACHED_CODE = 'resource-exhausted';

const GOING_BACK_ACTIONS = ['GO_BACK', 'POP'];

export interface GarminConnectFlow {
  loading: boolean;
  needsConsent: boolean;
  busy: boolean;
  outcome: GarminConnectOutcome | null;
  proceed: () => void;
}

async function requestAuthorizationUrl(): Promise<string | null> {
  try {
    const { data } = await functions().httpsCallable('startGarminConnection')();

    return v.parse(startResponseSchema, data).authorizationUrl;
  } catch (error) {
    if (getErrorCode(error) === USER_CAP_REACHED_CODE) return null;

    throw error;
  }
}

async function connectGarmin(): Promise<GarminAuthSessionOutcome> {
  const authorizationUrl = await requestAuthorizationUrl();

  if (authorizationUrl === null) return 'capReached';

  return garminAuthSessionOutcome(
    await WebBrowser.openAuthSessionAsync(
      authorizationUrl,
      GARMIN_REDIRECT_URI,
    ),
  );
}

function shownOutcome(
  failed: boolean,
  outcome: GarminAuthSessionOutcome | undefined,
): GarminConnectOutcome | null {
  if (failed) return 'error';

  return outcome === undefined || outcome === 'browserClosed' ? null : outcome;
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
    outcome: shownOutcome(connection.isError, connection.data),
    proceed,
  };
}
