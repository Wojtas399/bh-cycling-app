import { callableRequest } from '../../../test-utils/callableRequest';
import { deleteAccountHandler } from '../deleteAccount';

const USER_PATH = 'users/user-1';
const INTEGRATION_PATH = 'users/user-1/integrations/intervals';
const CONSENT_PATH = 'users/user-1/consents/healthData';
const NOTE_PATH = 'users/user-1/notes/note-1';
const OTHER_ATHLETE_PATH = 'users/user-2/integrations/intervals';
const ALL_PATHS = [
  USER_PATH,
  INTEGRATION_PATH,
  CONSENT_PATH,
  NOTE_PATH,
  OTHER_ATHLETE_PATH,
];

const mockDocs = new Map<string, unknown>();
const mockAuthUsers = new Set<string>();
let mockFirestoreDown = false;
let mockAuthDown = false;
let mockRevocations: { uid: string; integrationStored: boolean }[] = [];
let mockDataLeftWhenAuthUserDeleted: string[] | undefined;

function mockPathsOf(uid: string) {
  return [...mockDocs.keys()].filter(
    path => path === `users/${uid}` || path.startsWith(`users/${uid}/`),
  );
}

jest.mock('../../intervals/revokeToken', () => ({
  revokeIntervalsToken: async (uid: string) => {
    mockRevocations.push({
      uid,
      integrationStored: mockDocs.has(`users/${uid}/integrations/intervals`),
    });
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
    recursiveDelete: async ({ path }: { path: string }) => {
      if (mockFirestoreDown) throw new Error('firestore down');

      [...mockDocs.keys()]
        .filter(stored => stored === path || stored.startsWith(`${path}/`))
        .forEach(stored => mockDocs.delete(stored));
    },
  }),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    deleteUser: async (uid: string) => {
      if (mockAuthDown) {
        throw Object.assign(new Error('internal'), {
          code: 'auth/internal-error',
        });
      }

      if (!mockAuthUsers.has(uid)) {
        throw Object.assign(new Error('not found'), {
          code: 'auth/user-not-found',
        });
      }

      mockDataLeftWhenAuthUserDeleted = mockPathsOf(uid);
      mockAuthUsers.delete(uid);
    },
  }),
}));

const NOW_MS = 1_700_000_000_000;
const nowSeconds = NOW_MS / 1000;

function buildRequest(options: { authTimeSecondsAgo?: number | null } = {}) {
  const { authTimeSecondsAgo = 10 } = options;

  return callableRequest(undefined, {
    uid: 'user-1',
    claims:
      authTimeSecondsAgo === null
        ? {}
        : { auth_time: nowSeconds - authTimeSecondsAgo },
  });
}

function expectNothingTouched() {
  expect(mockRevocations).toEqual([]);
  expect([...mockDocs.keys()]).toEqual(ALL_PATHS);
  expect(mockAuthUsers.has('user-1')).toBe(true);
}

describe('deleteAccountHandler', () => {
  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(NOW_MS);
    mockFirestoreDown = false;
    mockAuthDown = false;
    mockRevocations = [];
    mockDataLeftWhenAuthUserDeleted = undefined;
    mockDocs.clear();
    ALL_PATHS.forEach(path => mockDocs.set(path, { stored: true }));
    mockAuthUsers.clear();
    mockAuthUsers.add('user-1');
    mockAuthUsers.add('user-2');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('rejects a caller whose email is not verified', async () => {
    await expect(
      deleteAccountHandler(
        callableRequest(undefined, {
          uid: 'user-1',
          claims: { auth_time: nowSeconds, email_verified: false },
        }),
      ),
    ).rejects.toMatchObject({ code: 'permission-denied' });

    expectNothingTouched();
  });

  it('rejects an unauthenticated call', async () => {
    await expect(
      deleteAccountHandler(callableRequest(undefined)),
    ).rejects.toMatchObject({ code: 'unauthenticated' });

    expectNothingTouched();
  });

  it('rejects a stale auth_time with failed-precondition and deletes nothing, since the Admin SDK skips the recent-login check', async () => {
    await expect(
      deleteAccountHandler(buildRequest({ authTimeSecondsAgo: 5 * 60 + 1 })),
    ).rejects.toMatchObject({ code: 'failed-precondition' });

    expectNothingTouched();
  });

  it('rejects a token without auth_time', async () => {
    await expect(
      deleteAccountHandler(buildRequest({ authTimeSecondsAgo: null })),
    ).rejects.toMatchObject({ code: 'failed-precondition' });

    expectNothingTouched();
  });

  it('accepts an auth_time exactly at the 5 minute limit', async () => {
    await expect(
      deleteAccountHandler(buildRequest({ authTimeSecondsAgo: 5 * 60 })),
    ).resolves.toEqual({ success: true });
  });

  it('revokes the integration, deletes users/{uid} recursively, then the Auth user last', async () => {
    await expect(deleteAccountHandler(buildRequest())).resolves.toEqual({
      success: true,
    });

    expect(mockRevocations).toEqual([
      { uid: 'user-1', integrationStored: true },
    ]);
    expect(mockDataLeftWhenAuthUserDeleted).toEqual([]);
    expect([...mockDocs.keys()]).toEqual([OTHER_ATHLETE_PATH]);
    expect([...mockAuthUsers]).toEqual(['user-2']);
  });

  it('succeeds on retry when the Auth user is already deleted', async () => {
    mockAuthUsers.delete('user-1');

    await expect(deleteAccountHandler(buildRequest())).resolves.toEqual({
      success: true,
    });
  });

  it('keeps the Auth user when the Firestore deletion fails, so a retry still passes the sign-in check', async () => {
    mockFirestoreDown = true;

    await expect(deleteAccountHandler(buildRequest())).rejects.toThrow(
      'firestore down',
    );

    expect(mockAuthUsers.has('user-1')).toBe(true);
  });

  it('propagates other Auth deletion errors', async () => {
    mockAuthDown = true;

    await expect(deleteAccountHandler(buildRequest())).rejects.toMatchObject({
      code: 'auth/internal-error',
    });
  });
});
