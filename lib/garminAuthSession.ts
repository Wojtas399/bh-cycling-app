const RETURN_TO = ['production', 'staging', 'dev'] as const;

export type ReturnTo = (typeof RETURN_TO)[number];

export type GarminCompletion = 'connected' | 'denied' | 'capReached';

export type GarminConnectOutcome = GarminCompletion | 'error';

export type GarminReturn = { state: string; code?: string };

const STATE_SECRET = /^[A-Za-z0-9_-]{43}$/;

export class GarminReturnUnreadableError extends Error {
  constructor() {
    super('The Garmin return address could not be read.');
    this.name = 'GarminReturnUnreadableError';
  }
}

export function garminReturnTo(appEnv: unknown): ReturnTo | null {
  return RETURN_TO.find(returnTo => returnTo === appEnv) ?? null;
}

function rawQueryValues(address: string, name: string): string[] {
  const [beforeFragment] = address.split('#');
  const queryStart = beforeFragment.indexOf('?');

  if (queryStart === -1) return [];

  return beforeFragment
    .slice(queryStart + 1)
    .split('&')
    .filter(pair => pair === name || pair.startsWith(`${name}=`))
    .map(pair => pair.slice(name.length + 1));
}

function decodedQueryValue(raw: string): string | null {
  try {
    return decodeURIComponent(raw.replace(/\+/g, ' '));
  } catch {
    return null;
  }
}

function isStateFor(returnTo: ReturnTo, state: string): boolean {
  return (
    state.startsWith(`${returnTo}.`) &&
    STATE_SECRET.test(state.slice(returnTo.length + 1))
  );
}

export function readGarminReturn(
  address: string,
  returnTo: ReturnTo,
): GarminReturn {
  const [state, ...otherStates] = rawQueryValues(address, 'state');
  const [rawCode, ...otherCodes] = rawQueryValues(address, 'code').filter(
    code => code !== '',
  );

  if (
    state === undefined ||
    otherStates.length > 0 ||
    otherCodes.length > 0 ||
    !isStateFor(returnTo, state)
  ) {
    throw new GarminReturnUnreadableError();
  }

  if (rawCode === undefined) return { state };

  const code = decodedQueryValue(rawCode);

  if (code === null) throw new GarminReturnUnreadableError();

  return { state, code };
}
