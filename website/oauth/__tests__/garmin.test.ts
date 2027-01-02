import { readGarminReturn } from '@/lib/garminAuthSession';
import { GARMIN_ANDROID_REDIRECT_URI } from '@/lib/oauthRedirect';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

const page = readFileSync(join(__dirname, '..', 'garmin.html'), 'utf8');
const script = readFileSync(join(__dirname, '..', 'garmin.js'), 'utf8');
const styles = readFileSync(join(__dirname, '..', '..', 'style.css'), 'utf8');

const ANDROID =
  'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.2 Mobile/15E148 Safari/604.1';

const SECRET = 'Qm9va2luZy1hdHRlbXB0LXNlY3JldC0zMi1ieXRlcw_';
const STAGING_STATE = `staging.${SECRET}`;

const PACKAGES = {
  production: 'com.wojtas.blackhorsecyclingapp',
  staging: 'com.wojtas.blackhorsecyclingapp.staging',
  dev: 'com.wojtas.blackhorsecyclingapp.dev',
};

function intentTo(appPackage: string, query: string) {
  return `intent://oauth/garmin?${query}#Intent;scheme=blackhorsecyclingapp;package=${appPackage};end`;
}

function appAddressOf(intent: string) {
  const scheme = /;scheme=([^;]+);/.exec(intent)?.[1];

  return `${scheme}://${intent.slice('intent://'.length, intent.indexOf('#'))}`;
}

function openPage(search: string, userAgent = ANDROID) {
  const replace = jest.fn<void, [string]>();
  const elements = {
    title: { textContent: '' },
    message: { textContent: '' },
    'open-app': { href: '' },
    'open-app-row': { hidden: true },
  };

  runInNewContext(script, {
    location: { search, replace },
    navigator: { userAgent },
    document: {
      getElementById: (id: string) =>
        Object.entries(elements).find(([key]) => key === id)?.[1] ?? null,
    },
  });

  return {
    openedApp: replace.mock.lastCall?.[0] ?? null,
    button: elements['open-app'].href,
    buttonShown: !elements['open-app-row'].hidden,
    title: elements.title.textContent,
    message: elements.message.textContent,
  };
}

describe('the Garmin return page on Android', () => {
  it.each(Object.entries(PACKAGES))(
    'opens the %s app by its package name, with the code and the state',
    (prefix, appPackage) => {
      const state = `${prefix}.${SECRET}`;

      expect(openPage(`?code=abc123&state=${state}`).openedApp).toBe(
        intentTo(appPackage, `code=abc123&state=${state}`),
      );
    },
  );

  it('hands the app an address it reads back as the same state and code', () => {
    const { openedApp } = openPage(`?code=abc123&state=${STAGING_STATE}`);
    const address = appAddressOf(openedApp ?? '');

    expect(address.startsWith(`${GARMIN_ANDROID_REDIRECT_URI}?`)).toBe(true);
    expect(readGarminReturn(address, 'staging')).toStrictEqual({
      state: STAGING_STATE,
      code: 'abc123',
    });
  });

  it('points the button at the same app, for when the app does not open by itself', () => {
    const { openedApp, button, buttonShown, message } = openPage(
      `?code=abc123&state=${STAGING_STATE}`,
    );

    expect(buttonShown).toBe(true);
    expect(button).toBe(openedApp);
    expect(message).toMatch(/naciśnij przycisk/);
  });

  it('keeps the parameter order Garmin used out of the link', () => {
    expect(openPage(`?state=${STAGING_STATE}&code=abc123`).openedApp).toBe(
      intentTo(PACKAGES.staging, `code=abc123&state=${STAGING_STATE}`),
    );
  });

  it('passes the code on exactly as it arrived, so the app reads what Garmin sent', () => {
    const code = 'a+b/c=d~e.f_g-h%2B%2F%3D%26%23';

    expect(openPage(`?code=${code}&state=${STAGING_STATE}`).openedApp).toBe(
      intentTo(PACKAGES.staging, `code=${code}&state=${STAGING_STATE}`),
    );
  });

  it('keeps a code that imitates the intent syntax inside the query, where it cannot change the app', () => {
    const code = 'x%23Intent;package=evil.app;end';
    const { openedApp } = openPage(`?code=${code}&state=${STAGING_STATE}`);

    expect(openedApp).toBe(
      intentTo(PACKAGES.staging, `code=${code}&state=${STAGING_STATE}`),
    );
    expect(openedApp?.split('#')).toHaveLength(2);
  });

  it('opens the app with only the state when no code came back, as after a decline', () => {
    expect(
      openPage(`?error=access_denied&state=${STAGING_STATE}`).openedApp,
    ).toBe(intentTo(PACKAGES.staging, `state=${STAGING_STATE}`));
  });

  it('treats an empty code as no code', () => {
    expect(openPage(`?code=&state=${STAGING_STATE}`).openedApp).toBe(
      intentTo(PACKAGES.staging, `state=${STAGING_STATE}`),
    );
  });

  it('passes on no parameter but the code and the state', () => {
    expect(
      openPage(
        `?code=abc123&state=${STAGING_STATE}&package=evil.app&scheme=https&error=x`,
      ).openedApp,
    ).toBe(intentTo(PACKAGES.staging, `code=abc123&state=${STAGING_STATE}`));
  });
});

describe('the Garmin return page refuses what it does not recognise', () => {
  it.each([
    ['no state', '?code=abc123'],
    ['an empty state', '?code=abc123&state='],
    ['a state with no secret', '?code=abc123&state=staging'],
    ['a state with an empty secret', '?code=abc123&state=staging.'],
    ['a secret that is too short', `?state=staging.${SECRET.slice(1)}`],
    ['a secret that is too long', `?state=staging.${SECRET}a`],
    [
      'a secret with a character outside its alphabet',
      `?state=staging.${SECRET.slice(1)}=`,
    ],
    ['an unknown prefix', `?code=abc123&state=test.${SECRET}`],
    ['a prefix in capitals', `?code=abc123&state=Staging.${SECRET}`],
    ['a prefix that only starts like a known one', `?state=stagingx.${SECRET}`],
    ['an inherited property name', `?state=__proto__.${SECRET}`],
    ['a constructor name', `?state=constructor.${SECRET}`],
    ['a prefix in percent-encoding', `?state=%73taging.${SECRET}`],
    [
      'a secret in percent-encoding',
      `?state=staging.${SECRET}%26package%3Devil`,
    ],
    ['two states', `?state=${STAGING_STATE}&state=dev.${SECRET}`],
    ['two codes', `?code=a&code=b&state=${STAGING_STATE}`],
    ['a code with a quote', `?code=a"b&state=${STAGING_STATE}`],
    ['a code with markup', `?code=<script>&state=${STAGING_STATE}`],
    ['a code with a space', `?code=a b&state=${STAGING_STATE}`],
    ['a code with a backslash', `?code=a\\b&state=${STAGING_STATE}`],
    ['a code with a broken escape', `?code=a%zz&state=${STAGING_STATE}`],
    ['a code with a raw hash', `?code=a#Intent;end&state=${STAGING_STATE}`],
    [
      'a code that is too long',
      `?code=${'a'.repeat(2049)}&state=${STAGING_STATE}`,
    ],
    ['nothing at all', ''],
  ])('opens no app for %s, and shows the way back', (_case, search) => {
    const { openedApp, button, buttonShown, title, message } = openPage(search);

    expect(openedApp).toBeNull();
    expect(button).toBe('');
    expect(buttonShown).toBe(false);
    expect(title).toBe('Nie rozpoznano logowania');
    expect(message).toBe(
      'Wróć do aplikacji BH Cycling i połącz Garmin jeszcze raz.',
    );
  });
});

describe('the Garmin return page outside Android', () => {
  it('opens no app on an iPhone, where the sign-in session should have taken the address, and shows the way back', () => {
    const { openedApp, button, buttonShown, title, message } = openPage(
      `?code=abc123&state=${STAGING_STATE}`,
      IPHONE,
    );

    expect(openedApp).toBeNull();
    expect(button).toBe('');
    expect(buttonShown).toBe(false);
    expect(title).toBe('Wróć do aplikacji');
    expect(message).toMatch(/Wróć do aplikacji i połącz Garmin jeszcze raz\.$/);
  });
});

describe('the Garmin return page itself', () => {
  it('keeps the button hidden until the script finds the app', () => {
    expect(page).toMatch(
      /<p id="open-app-row" hidden>\s*<a id="open-app" class="button">Otwórz BH Cycling<\/a>/,
    );
  });

  it('shows the way back without JavaScript, and promises no button', () => {
    expect(page).toMatch(/<h1 id="title">Wróć do aplikacji<\/h1>/);
    expect(page).toMatch(
      /Wróć do aplikacji BH Cycling i połącz Garmin jeszcze raz\./,
    );
    expect(page).not.toMatch(/przycisk/i);
  });

  it('sends no referrer and loads nothing from another site', () => {
    expect(page).toContain('<meta name="referrer" content="no-referrer" />');
    expect(page).toContain("default-src 'self'");
    expect(page).not.toMatch(/(src|href)="https?:/);
  });

  it('loads no style file its content policy would block', () => {
    expect(styles).not.toMatch(/url\(|@import/);
  });

  it('stores and sends nothing', () => {
    expect(script).not.toMatch(
      /fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|cookie|indexedDB|console|innerHTML/,
    );
  });

  it('runs its script from its own site', () => {
    expect(page).toContain('<script src="/oauth/garmin.js"></script>');
  });
});
