import { getSignInMethods } from './signInMethods';
import type { FirebaseAuthTypes } from '@react-native-firebase/auth';

type UserWithPassword = Pick<
  FirebaseAuthTypes.User,
  'providerData' | 'getIdTokenResult'
>;

export function canSignInWithPasswordAndGoogle(
  user: Pick<UserWithPassword, 'providerData'>,
): boolean {
  const methods = getSignInMethods(user);

  return methods.includes('email') && methods.includes('google');
}

export async function hasUnconfirmedPassword(
  user: UserWithPassword,
): Promise<boolean> {
  if (!canSignInWithPasswordAndGoogle(user)) return false;

  const { signInProvider, claims } = await user.getIdTokenResult();

  return signInProvider === 'google.com' && claims.passwordConfirmed !== true;
}
