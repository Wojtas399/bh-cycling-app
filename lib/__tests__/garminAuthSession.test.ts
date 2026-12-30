import { garminAuthSessionOutcome } from '../garminAuthSession';
import { GARMIN_REDIRECT_URI } from '../oauthRedirect';
import { WebBrowserResultType } from 'expo-web-browser';

function returnedWith(query: string) {
  return { type: 'success' as const, url: `${GARMIN_REDIRECT_URI}${query}` };
}

describe('garminAuthSessionOutcome', () => {
  it.each(['connected', 'denied', 'capReached', 'error'] as const)(
    'reads the %s result the redirect page forwards',
    result => {
      expect(garminAuthSessionOutcome(returnedWith(`?result=${result}`))).toBe(
        result,
      );
    },
  );

  it('treats a return with no result as an error', () => {
    expect(garminAuthSessionOutcome(returnedWith(''))).toBe('error');
  });

  it('treats a result it does not know as an error', () => {
    expect(garminAuthSessionOutcome(returnedWith('?result=granted'))).toBe(
      'error',
    );
  });

  it('reads the result among other parameters', () => {
    expect(
      garminAuthSessionOutcome(returnedWith('?state=abc&result=denied')),
    ).toBe('denied');
  });

  it.each([
    WebBrowserResultType.CANCEL,
    WebBrowserResultType.DISMISS,
    WebBrowserResultType.LOCKED,
  ])('treats a browser that ended with %s as closed', type => {
    expect(garminAuthSessionOutcome({ type })).toBe('browserClosed');
  });
});
