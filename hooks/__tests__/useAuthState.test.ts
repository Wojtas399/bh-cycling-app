import { useAuthState } from '../useAuthState';
import { act, renderHook } from '@testing-library/react-native';

jest.mock('@/lib/earlierInstallSession', () => ({
  endSessionOfEarlierInstall: async () => undefined,
}));

type User = {
  emailVerified: boolean;
  providerData: { providerId: string }[];
  getIdTokenResult: () => Promise<{
    signInProvider: string;
    claims: Record<string, unknown>;
  }>;
} | null;

function user({
  emailVerified = true,
  providers = ['password'],
  signInProvider = 'google.com',
  claims = {},
}: {
  emailVerified?: boolean;
  providers?: string[];
  signInProvider?: string;
  claims?: Record<string, unknown>;
} = {}): NonNullable<User> {
  return {
    emailVerified,
    providerData: providers.map(providerId => ({ providerId })),
    getIdTokenResult: async () => ({ signInProvider, claims }),
  };
}

const PASSWORD_AND_GOOGLE = ['password', 'google.com'];

const mockOnUserChanged = jest.fn((_listener: (user: User) => void) =>
  jest.fn(),
);

jest.mock('@/lib/firebase', () => ({
  auth: () => ({ onUserChanged: mockOnUserChanged }),
}));

async function emitUser(user: User) {
  const listener = mockOnUserChanged.mock.calls[0][0];

  await act(() => {
    listener(user);
  });
}

describe('useAuthState', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('is unknown before Firebase reports the user', async () => {
    const { result } = await renderHook(() => useAuthState());

    expect(result.current).toBe('unknown');
  });

  it('is signed out when Firebase reports no user', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(null);

    expect(result.current).toBe('signedOut');
  });

  it('is unverified when the user has not verified their email', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user({ emailVerified: false }));

    expect(result.current).toBe('unverified');
  });

  it('is verified when the user has verified their email', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user());

    expect(result.current).toBe('verified');
  });

  it('becomes signed out when the session ends mid-session', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user());
    await emitUser(null);

    expect(result.current).toBe('signedOut');
  });

  it('becomes verified when a reload finds the email verified', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user({ emailVerified: false }));
    await emitUser(user());

    expect(result.current).toBe('verified');
  });

  it('asks about the password after a Google sign-in to an account that has one', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user({ providers: PASSWORD_AND_GOOGLE }));

    expect(result.current).toBe('passwordUnconfirmed');
  });

  it('is verified once the refreshed token says the password is confirmed', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser(user({ providers: PASSWORD_AND_GOOGLE }));
    await emitUser(
      user({
        providers: PASSWORD_AND_GOOGLE,
        claims: { passwordConfirmed: true },
      }),
    );

    expect(result.current).toBe('verified');
  });

  it('opens the app when the token cannot be read, so an athlete without a connection is not locked out', async () => {
    const { result } = await renderHook(() => useAuthState());

    await emitUser({
      ...user({ providers: PASSWORD_AND_GOOGLE }),
      getIdTokenResult: async () => {
        throw new Error('offline');
      },
    });

    expect(result.current).toBe('verified');
  });

  it('stays signed out when the user signs out before the token is read', async () => {
    const { result } = await renderHook(() => useAuthState());
    let answer: (unread: { signInProvider: string; claims: object }) => void;

    await emitUser({
      ...user({ providers: PASSWORD_AND_GOOGLE }),
      getIdTokenResult: () =>
        new Promise(resolve => {
          answer = value =>
            resolve({ claims: {}, signInProvider: value.signInProvider });
        }),
    });
    await emitUser(null);
    await act(async () => answer({ signInProvider: 'google.com', claims: {} }));

    expect(result.current).toBe('signedOut');
  });

  it('is unknown again once nothing listens', async () => {
    const first = await renderHook(() => useAuthState());

    await emitUser(user());
    await first.unmount();

    const { result } = await renderHook(() => useAuthState());

    expect(result.current).toBe('unknown');
  });

  it('keeps one Firebase listener for every component that reads it', async () => {
    const first = await renderHook(() => useAuthState());
    const second = await renderHook(() => useAuthState());

    await emitUser(user({ emailVerified: false }));

    expect(mockOnUserChanged).toHaveBeenCalledTimes(1);
    expect(first.result.current).toBe('unverified');
    expect(second.result.current).toBe('unverified');
  });
});
