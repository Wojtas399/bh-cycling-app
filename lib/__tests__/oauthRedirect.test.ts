import {
  GARMIN_ANDROID_REDIRECT_URI,
  GARMIN_REDIRECT_URI,
  INTERVALS_REDIRECT_URI,
  routeForSystemPath,
} from '../oauthRedirect';

jest.mock('expo-constants', () => ({
  __esModule: true,
  default: {
    expoConfig: {
      extra: {
        intervalsRedirectUri:
          'https://bh-cycling.web.app/oauth/intervals/staging',
      },
    },
  },
}));

describe('routeForSystemPath', () => {
  it('keeps the router off the Intervals.icu OAuth redirect, which the auth session handles', () => {
    expect(
      routeForSystemPath(`${INTERVALS_REDIRECT_URI}?code=abc&state=xyz`),
    ).toBeNull();
  });

  it('keeps the router off the OAuth redirect when it arrives as a path', () => {
    expect(routeForSystemPath('/oauth/intervals?code=abc')).toBeNull();
  });

  it('keeps the router off both Garmin return addresses, which the auth session handles', () => {
    const query = '?code=abc&state=staging.xyz';

    expect(routeForSystemPath(`${GARMIN_REDIRECT_URI}${query}`)).toBeNull();
    expect(
      routeForSystemPath(`${GARMIN_ANDROID_REDIRECT_URI}${query}`),
    ).toBeNull();
    expect(routeForSystemPath(`/oauth/garmin${query}`)).toBeNull();
    expect(routeForSystemPath(GARMIN_ANDROID_REDIRECT_URI)).toBeNull();
  });

  it('returns from Garmin to the shared website address, and on Android to the address its page opens', () => {
    expect(GARMIN_REDIRECT_URI).toBe('https://bh-cycling.web.app/oauth/garmin');
    expect(GARMIN_ANDROID_REDIRECT_URI).toBe(
      'blackhorsecyclingapp://oauth/garmin',
    );
  });

  it('keeps the router off the custom-scheme redirect of older builds', () => {
    expect(
      routeForSystemPath('blackhorsecyclingapp://oauth/intervals?code=abc'),
    ).toBeNull();
  });

  it('passes every other link through unchanged', () => {
    expect(routeForSystemPath('blackhorsecyclingapp://calendar')).toBe(
      'blackhorsecyclingapp://calendar',
    );
    expect(routeForSystemPath('/settings')).toBe('/settings');
  });

  it('passes through a route whose name only starts like the redirect', () => {
    expect(routeForSystemPath('/oauthentic')).toBe('/oauthentic');
  });
});
