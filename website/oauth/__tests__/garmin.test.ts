import { GARMIN_REDIRECT_URI } from '@/lib/oauthRedirect';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const page = readFileSync(join(__dirname, '..', 'garmin.html'), 'utf8');
const script = readFileSync(join(__dirname, '..', 'garmin.js'), 'utf8');

function openPage(search: string) {
  const replace = jest.fn<void, [string]>();
  const openAppLink = { href: '' };

  runInNewContext(script, {
    URLSearchParams,
    location: { search, replace },
    document: {
      getElementById: (id: string) => (id === 'open-app' ? openAppLink : null),
    },
  });

  return { forwardedTo: replace.mock.calls.at(-1)?.[0], openAppLink };
}

describe('the Garmin redirect page', () => {
  it.each(['connected', 'denied', 'capReached', 'error'])(
    'forwards the %s result to the app',
    result => {
      expect(openPage(`?result=${result}`).forwardedTo).toBe(
        `${GARMIN_REDIRECT_URI}?result=${result}`,
      );
    },
  );

  it('forwards a result it does not know as an error', () => {
    expect(openPage('?result=granted').forwardedTo).toBe(
      `${GARMIN_REDIRECT_URI}?result=error`,
    );
  });

  it('forwards a missing result as an error', () => {
    expect(openPage('').forwardedTo).toBe(
      `${GARMIN_REDIRECT_URI}?result=error`,
    );
  });

  it('forwards only the result, never another parameter', () => {
    expect(
      openPage('?code=secret&result=connected&state=xyz').forwardedTo,
    ).toBe(`${GARMIN_REDIRECT_URI}?result=connected`);
  });

  it('forwards a result smuggling more parameters as an error', () => {
    expect(
      openPage(`?result=${encodeURIComponent('connected&code=secret')}`)
        .forwardedTo,
    ).toBe(`${GARMIN_REDIRECT_URI}?result=error`);
  });

  it('points the open-the-app button at the same link, for when the app does not open by itself', () => {
    const { forwardedTo, openAppLink } = openPage('?result=denied');

    expect(openAppLink.href).toBe(forwardedTo);
  });

  it('shows a button back to the app and runs the forwarding script', () => {
    expect(page).toMatch(/<a[^>]*id="open-app"[^>]*>\s*Otwórz BH Cycling\s*</);
    expect(page).toContain('<script src="/oauth/garmin.js"></script>');
  });
});
