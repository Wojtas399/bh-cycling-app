import { callableRequest } from '../../test-utils/callableRequest';
import { requireVerifiedCaller } from '../requireVerifiedCaller';

const mockStoredDocs = new Map<string, unknown>();

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({
    doc: (path: string) => ({
      get: async () => ({
        exists: mockStoredDocs.has(path),
        data: () => mockStoredDocs.get(path),
      }),
    }),
  }),
}));

const ENDED_SESSIONS_PATH = 'users/user-1/security/endedSessions';

function signedInAt(auth_time: number) {
  return callableRequest(undefined, { uid: 'user-1', claims: { auth_time } });
}

describe('requireVerifiedCaller', () => {
  beforeEach(() => {
    mockStoredDocs.clear();
  });

  it('rejects a call with no signed-in user', async () => {
    await expect(
      requireVerifiedCaller(callableRequest(undefined)),
    ).rejects.toMatchObject({ code: 'unauthenticated' });
  });

  it('accepts any session of an athlete who never ended their sessions', async () => {
    await expect(requireVerifiedCaller(signedInAt(100))).resolves.toMatchObject(
      { uid: 'user-1' },
    );
  });

  it.each([99, 100])(
    'rejects a session opened at %i when sessions ended at 100',
    async authTime => {
      mockStoredDocs.set(ENDED_SESSIONS_PATH, { endedAtSeconds: 100 });

      await expect(
        requireVerifiedCaller(signedInAt(authTime)),
      ).rejects.toMatchObject({ code: 'unauthenticated' });
    },
  );

  it('accepts a session opened after the old ones ended', async () => {
    mockStoredDocs.set(ENDED_SESSIONS_PATH, { endedAtSeconds: 100 });

    await expect(requireVerifiedCaller(signedInAt(101))).resolves.toMatchObject(
      { uid: 'user-1' },
    );
  });

  it('rejects everyone when the record of ended sessions cannot be read', async () => {
    mockStoredDocs.set(ENDED_SESSIONS_PATH, { endedAtSeconds: 'yesterday' });

    await expect(requireVerifiedCaller(signedInAt(101))).rejects.toThrow();
  });
});
