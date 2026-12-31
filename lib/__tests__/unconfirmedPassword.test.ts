import { hasUnconfirmedPassword } from '../unconfirmedPassword';

function user({
  providers = ['password', 'google.com'],
  signInProvider = 'google.com',
  claims = {},
}: {
  providers?: string[];
  signInProvider?: string;
  claims?: Record<string, unknown>;
}) {
  return {
    providerData: providers.map(providerId => ({
      providerId,
      uid: 'rider',
    })),
    getIdTokenResult: async () => ({
      token: 'token',
      authTime: '',
      issuedAtTime: '',
      expirationTime: '',
      signInProvider,
      claims,
    }),
  };
}

describe('hasUnconfirmedPassword', () => {
  it('is true after a Google sign-in to an account that also has a password', async () => {
    await expect(hasUnconfirmedPassword(user({}))).resolves.toBe(true);
  });

  it('is false once the athlete confirmed the password', async () => {
    await expect(
      hasUnconfirmedPassword(user({ claims: { passwordConfirmed: true } })),
    ).resolves.toBe(false);
  });

  it('is false for a session opened with the password, whose holder cannot vouch for it', async () => {
    await expect(
      hasUnconfirmedPassword(user({ signInProvider: 'password' })),
    ).resolves.toBe(false);
  });

  it.each([[['password']], [['google.com']]])(
    'is false when %j is the only way in',
    async providers => {
      await expect(hasUnconfirmedPassword(user({ providers }))).resolves.toBe(
        false,
      );
    },
  );
});
