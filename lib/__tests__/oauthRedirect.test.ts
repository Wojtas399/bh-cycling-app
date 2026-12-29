import { INTERVALS_REDIRECT_URI, routeForSystemPath } from '../oauthRedirect';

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

  it('keeps the router off the OAuth redirect when the app cold starts from it', () => {
    expect(routeForSystemPath(INTERVALS_REDIRECT_URI)).toBeNull();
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
