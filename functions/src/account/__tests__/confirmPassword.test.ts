import { callableRequest } from '../../../test-utils/callableRequest';
import { confirmPasswordHandler } from '../confirmPassword';

const setCustomUserClaimsMock = jest.fn();

jest.mock('firebase-admin/auth', () => ({
  getAuth: () => ({ setCustomUserClaims: setCustomUserClaimsMock }),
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

  it('rejects an unauthenticated call', async () => {
    await expect(
      confirmPasswordHandler(callableRequest(undefined)),
    ).rejects.toMatchObject({ code: 'unauthenticated' });

    expect(setCustomUserClaimsMock).not.toHaveBeenCalled();
  });
});
