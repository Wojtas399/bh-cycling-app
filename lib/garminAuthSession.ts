import type { WebBrowserAuthSessionResult } from 'expo-web-browser';

const GARMIN_CONNECT_OUTCOMES = [
  'connected',
  'denied',
  'capReached',
  'error',
] as const;

export type GarminConnectOutcome = (typeof GARMIN_CONNECT_OUTCOMES)[number];

export type GarminAuthSessionOutcome = GarminConnectOutcome | 'browserClosed';

function isGarminConnectOutcome(
  value: string | null,
): value is GarminConnectOutcome {
  return GARMIN_CONNECT_OUTCOMES.some(outcome => outcome === value);
}

export function garminAuthSessionOutcome(
  result: WebBrowserAuthSessionResult,
): GarminAuthSessionOutcome {
  if (result.type !== 'success') return 'browserClosed';

  const forwarded = new URL(result.url).searchParams.get('result');

  return isGarminConnectOutcome(forwarded) ? forwarded : 'error';
}
