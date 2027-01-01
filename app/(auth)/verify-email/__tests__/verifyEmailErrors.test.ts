import { mapVerifyEmailError } from '../verifyEmailErrors';

describe('mapVerifyEmailError', () => {
  it('falls back to the generic form error', () => {
    expect(mapVerifyEmailError('auth/something-else')).toEqual({
      key: 'verifyEmail.errors.generic',
    });
    expect(mapVerifyEmailError('')).toEqual({
      key: 'verifyEmail.errors.generic',
    });
  });
});
