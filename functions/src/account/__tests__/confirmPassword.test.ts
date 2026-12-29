import { callableRequest } from '../../../test-utils/callableRequest';
import { confirmPasswordHandler } from '../confirmPassword';

const setCustomUserClaimsMock = jest.fn();
let mockGoogleEmail = 'rider@example.com';

jest.mock('firebase-admin/firestore', () => ({
  getFirestore: () => ({
    doc: () => ({ get: async () => ({ exists: false }) }),
  }),
}));

jest.mock('firebase-admin/auth', () => ({
  getAuth: () => ({
    getUser: async (uid: string) => ({
      uid,
      email: 'rider@example.com',
      providerData: [
        { providerId: 'password', email: 'rider@example.com' },
        { providerId: 'google.com', email: mockGoogleEmail },
      ],
    }),
    setCustomUserClaims: setCustomUserClaimsMock,
  }),
}));

function signedInThrough(sign_in_provider: string) {
  return callableRequest(undefined, {
    uid: 'user-1',
    claims: { firebase: { sign_in_provider, identities: {} } },
  });
}

describe('confirmPasswordHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGoogleEmail = 'rider@example.com';
  });

  it('marks the password as confirmed for an athlete signed in through Google', async () => {
    await expect(
      confirmPasswordHandler(signedInThrough('google.com')),
    ).resolves.toEqual({ success: true });

    expect(setCustomUserClaimsMock).toHaveBeenCalledWith('user-1', {
      passwordConfirmed: true,
    });
  });

  it('rejects a session opened with the password itself, so the password cannot vouch for itself', async () => {
    await expect(
      confirmPasswordHandler(signedInThrough('password')),
    ).rejects.toMatchObject({ code: 'permission-denied' });

    expect(setCustomUserClaimsMock).not.toHaveBeenCalled();
  });

  it("rejects a Google account with another email, which doesn't prove who owns the account's email", async () => {
    mockGoogleEmail = 'someone.else@example.com';

    await expect(
      confirmPasswordHandler(signedInThrough('google.com')),
    ).rejects.toMatchObject({ code: 'permission-denied' });

    expect(setCustomUserClaimsMock).not.toHaveBeenCalled();
  });

  it('rejects an unauthenticated call', async () => {
    await expect(
      confirmPasswordHandler(callableRequest(undefined)),
    ).rejects.toMatchObject({ code: 'unauthenticated' });

    expect(setCustomUserClaimsMock).not.toHaveBeenCalled();
  });
});
