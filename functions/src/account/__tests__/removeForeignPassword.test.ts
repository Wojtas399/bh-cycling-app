import { callableRequest } from '../../../test-utils/callableRequest';
import { removeForeignPasswordHandler } from '../removeForeignPassword';

interface MockAccount {
  email?: string;
  password?: string;
  providers: string[];
  refreshTokensRevoked: boolean;
}

const STRANGERS_PASSWORD = 'strangers-password';
const EMAIL = 'rider@example.com';
const INTEGRATION_PATH = 'users/user-1/integrations/intervals';
const CONSENT_PATH = 'users/user-1/consents/healthData';
const PREFERENCES_PATH = 'users/user-1/preferences/features';
const GARMIN_ACTIVITY_PATH = 'users/user-1/garminActivities/1';
const ENDED_SESSIONS_PATH = 'users/user-1/security/endedSessions';

const mockDocs = new Map<string, unknown>();
let mockAccount: MockAccount;
let mockFirestoreDown = false;
let mockTokenRevokedWhileStored = false;

jest.mock('../../intervals/revokeToken', () => ({
  revokeIntervalsToken: async () => {
    mockTokenRevokedWhileStored = mockDocs.has(
      'users/user-1/integrations/intervals',
    );
  },
}));

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({
    doc: (path: string) => ({
      path,
      get: async () => ({
        exists: mockDocs.has(path),
        data: () => mockDocs.get(path),
      }),
    }),
    batch: () => {
      const writes: (() => void)[] = [];
      const batch = {
        set: ({ path }: { path: string }, data: unknown) => {
          writes.push(() => mockDocs.set(path, data));

          return batch;
        },
        update: ({ path }: { path: string }, data: object) => {
          writes.push(() =>
            mockDocs.set(path, { ...Object(mockDocs.get(path)), ...data }),
          );

          return batch;
        },
        delete: ({ path }: { path: string }) => {
          writes.push(() => mockDocs.delete(path));

          return batch;
        },
        commit: async () => {
          if (mockFirestoreDown) throw new Error('firestore down');

          writes.forEach(write => write());
        },
      };

      return batch;
    },
  }),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    getUser: async (uid: string) => ({
      uid,
      email: mockAccount.email,
      providerData: mockAccount.providers.map(providerId => ({
        providerId,
        email: mockAccount.email,
      })),
    }),
    updateUser: async (
      _uid: string,
      {
        email,
        password,
        providersToUnlink = [],
      }: { email?: string; password?: string; providersToUnlink?: string[] },
    ) => {
      if (password) mockAccount.password = password;

      if (providersToUnlink.includes('password')) {
        delete mockAccount.password;
        delete mockAccount.email;
      }

      mockAccount.providers = mockAccount.providers.filter(
        provider => !providersToUnlink.includes(provider),
      );

      if (email) mockAccount.email = email;
    },
    revokeRefreshTokens: async () => {
      mockAccount.refreshTokensRevoked = true;
    },
  }),
}));

function signedInThrough(sign_in_provider: string) {
  return callableRequest(undefined, {
    uid: 'user-1',
    claims: { firebase: { sign_in_provider, identities: {} } },
  });
}

describe('removeForeignPasswordHandler', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(1_700_000_000_900);
    mockFirestoreDown = false;
    mockTokenRevokedWhileStored = false;
    mockAccount = {
      email: EMAIL,
      password: STRANGERS_PASSWORD,
      providers: ['password', 'google.com', 'facebook.com'],
      refreshTokensRevoked: false,
    };
    mockDocs.clear();
    mockDocs.set(INTEGRATION_PATH, { accessToken: 'token' });
    mockDocs.set(CONSENT_PATH, { consentVersion: 5, ageConfirmed: true });
    mockDocs.set(GARMIN_ACTIVITY_PATH, { name: 'Ride' });
    mockDocs.set(PREFERENCES_PATH, { weightEnabled: true });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('leaves Google as the only way in and keeps the email', async () => {
    await removeForeignPasswordHandler(signedInThrough('google.com'));

    expect(mockAccount).toEqual({
      email: EMAIL,
      providers: ['google.com'],
      refreshTokensRevoked: true,
    });
  });

  it('ends every session opened until now', async () => {
    await removeForeignPasswordHandler(signedInThrough('google.com'));

    expect(mockDocs.get(ENDED_SESSIONS_PATH)).toEqual({
      endedAtSeconds: 1_700_000_000,
    });
  });

  it('disconnects Intervals.icu but keeps the preferences and the Garmin data', async () => {
    await removeForeignPasswordHandler(signedInThrough('google.com'));

    expect(mockTokenRevokedWhileStored).toBe(true);
    expect(mockDocs.has(INTEGRATION_PATH)).toBe(false);
    expect(mockDocs.get(PREFERENCES_PATH)).toEqual({ weightEnabled: true });
    expect(mockDocs.has(GARMIN_ACTIVITY_PATH)).toBe(true);
  });

  it('makes the Health Data Consent outdated instead of deleting it, since the Garmin backend deletes all Garmin data when the record disappears', async () => {
    await removeForeignPasswordHandler(signedInThrough('google.com'));

    expect(mockDocs.get(CONSENT_PATH)).toEqual({
      consentVersion: 0,
      ageConfirmed: true,
    });
  });

  it('creates no Health Data Consent for an athlete who never gave one', async () => {
    mockDocs.delete(CONSENT_PATH);

    await removeForeignPasswordHandler(signedInThrough('google.com'));

    expect(mockDocs.has(CONSENT_PATH)).toBe(false);
  });

  it("closes the stranger's way in but keeps a password when it fails halfway, so the app asks again", async () => {
    mockFirestoreDown = true;

    await expect(
      removeForeignPasswordHandler(signedInThrough('google.com')),
    ).rejects.toThrow('firestore down');

    expect(mockAccount.password).not.toBe(STRANGERS_PASSWORD);
    expect(mockAccount.providers).toContain('password');
  });

  it('rejects a session opened with the password', async () => {
    await expect(
      removeForeignPasswordHandler(signedInThrough('password')),
    ).rejects.toMatchObject({ code: 'permission-denied' });

    expect(mockAccount.password).toBe(STRANGERS_PASSWORD);
    expect(mockDocs.has(INTEGRATION_PATH)).toBe(true);
  });
});
