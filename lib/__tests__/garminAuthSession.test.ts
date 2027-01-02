import {
  GarminReturnUnreadableError,
  garminReturnTo,
  readGarminReturn,
} from '../garminAuthSession';
import {
  GARMIN_ANDROID_REDIRECT_URI,
  GARMIN_REDIRECT_URI,
} from '../oauthRedirect';

const SECRET = 'Qm9va2luZy1hdHRlbXB0LXNlY3JldC0zMi1ieXRlcw_';
const STATE = `staging.${SECRET}`;
const CODE = 'c0de-from-the-sign-in';

function addressWith(query: string, base = GARMIN_REDIRECT_URI) {
  return `${base}${query}`;
}

function readsAsUnreadable(address: string): boolean {
  try {
    readGarminReturn(address, 'staging');
  } catch (error) {
    return error instanceof GarminReturnUnreadableError;
  }

  return false;
}

describe('garminReturnTo', () => {
  it.each(['production', 'staging', 'dev'] as const)(
    'names the %s app as the one to return to',
    appEnv => {
      expect(garminReturnTo(appEnv)).toBe(appEnv);
    },
  );

  it.each([undefined, null, '', 'Staging', 'test', '__proto__', 'constructor'])(
    'names no app for the environment %p',
    appEnv => {
      expect(garminReturnTo(appEnv)).toBeNull();
    },
  );
});

describe('readGarminReturn', () => {
  it.each([
    ['the address the iOS sign-in session takes', GARMIN_REDIRECT_URI],
    ['the address the page opens on Android', GARMIN_ANDROID_REDIRECT_URI],
  ])('reads the state and the code from %s', (_case, base) => {
    expect(
      readGarminReturn(
        addressWith(`?code=${CODE}&state=${STATE}`, base),
        'staging',
      ),
    ).toStrictEqual({ state: STATE, code: CODE });
  });

  it('reads them in any order', () => {
    expect(
      readGarminReturn(addressWith(`?state=${STATE}&code=${CODE}`), 'staging'),
    ).toStrictEqual({ state: STATE, code: CODE });
  });

  it('reads the state alone when no code came back, as after a decline', () => {
    expect(
      readGarminReturn(
        addressWith(`?error=access_denied&state=${STATE}`),
        'staging',
      ),
    ).toStrictEqual({ state: STATE });
  });

  it('treats an empty code as no code', () => {
    expect(
      readGarminReturn(addressWith(`?code=&state=${STATE}`), 'staging'),
    ).toStrictEqual({ state: STATE });
  });

  it('decodes the code the way a query carries it', () => {
    expect(
      readGarminReturn(
        addressWith(`?code=a%2Bb%2Fc%3Dd+e&state=${STATE}`),
        'staging',
      ),
    ).toStrictEqual({ state: STATE, code: 'a+b/c=d e' });
  });

  it('reads no other parameter as the code', () => {
    expect(
      readGarminReturn(
        addressWith(`?xcode=${CODE}&code_verifier=v&state=${STATE}`),
        'staging',
      ),
    ).toStrictEqual({ state: STATE });
  });

  it('reads nothing from the fragment', () => {
    expect(
      readGarminReturn(addressWith(`?state=${STATE}#code=${CODE}`), 'staging'),
    ).toStrictEqual({ state: STATE });
    expect(readsAsUnreadable(addressWith(`#code=${CODE}&state=${STATE}`))).toBe(
      true,
    );
  });

  it.each([
    ['no query', ''],
    ['no state', `?code=${CODE}`],
    ['an empty state', `?code=${CODE}&state=`],
    ['a state with no secret', `?code=${CODE}&state=staging`],
    ['a state with an empty secret', `?code=${CODE}&state=staging.`],
    ['a secret that is too short', `?state=staging.${SECRET.slice(1)}`],
    ['a secret that is too long', `?state=staging.${SECRET}a`],
    [
      'a secret with a character outside its alphabet',
      `?state=staging.${SECRET.slice(1)}=`,
    ],
    ['a secret in percent-encoding', `?state=staging.${SECRET.slice(3)}%41`],
    ['a state of another app', `?code=${CODE}&state=production.${SECRET}`],
    ['a prefix that only starts like ours', `?state=stagingx.${SECRET}`],
    ['a prefix in capitals', `?state=Staging.${SECRET}`],
    ['an inherited property name as the prefix', `?state=__proto__.${SECRET}`],
    ['a constructor name as the prefix', `?state=constructor.${SECRET}`],
    ['a state that smuggles a code', `?state=${STATE}%26code%3D${CODE}`],
    ['two states', `?state=${STATE}&state=staging.${SECRET.toUpperCase()}`],
    ['two codes', `?code=${CODE}&code=other&state=${STATE}`],
    ['a code with a broken escape', `?code=a%E0%A4%A&state=${STATE}`],
  ])('fails on an address with %s', (_case, query) => {
    expect(readsAsUnreadable(addressWith(query))).toBe(true);
  });

  it('fails with an error that holds no part of the address', () => {
    const address = addressWith(`?code=${CODE}%E0%A4%A&state=${STATE}`);
    let thrown: unknown = null;

    try {
      readGarminReturn(address, 'staging');
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(GarminReturnUnreadableError);

    const shown =
      thrown instanceof Error ? `${thrown.message}${thrown.stack}` : '';

    for (const part of [CODE, SECRET, 'bh-cycling.web.app', 'state=']) {
      expect(shown).not.toContain(part);
    }
  });
});
