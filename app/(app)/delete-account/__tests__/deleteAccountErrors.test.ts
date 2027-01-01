import { mapDeleteAccountError } from '../deleteAccountErrors';

describe('mapDeleteAccountError', () => {
  it.each(['auth/wrong-password', 'auth/invalid-credential'])(
    'sends %s to the password field',
    code => {
      expect(mapDeleteAccountError(code)).toEqual({
        field: 'password',
        key: 'deleteAccount.errors.passwordInvalid',
      });
    },
  );

  it.each(['failed-precondition', 'functions/failed-precondition'])(
    'asks for reauthentication again on %s',
    code => {
      expect(mapDeleteAccountError(code)).toEqual({
        key: 'deleteAccount.errors.reauthRequired',
      });
    },
  );
});
