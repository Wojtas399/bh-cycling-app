import { signUpSchema } from '../signUpSchema';
import { firstIssuePerField } from '@/test-utils/schemaIssues';

function errors(input: Record<string, string>) {
  return firstIssuePerField(signUpSchema, input);
}

describe('signUpSchema', () => {
  it('compares the passwords exactly, without trimming', () => {
    expect(
      errors({
        email: 'rider@example.com',
        password: 'password-1',
        confirmPassword: 'password-1 ',
      }),
    ).toEqual({ confirmPassword: 'validation.passwordsMismatch' });
  });

  it('shows the mismatch even while the other fields have their own errors', () => {
    expect(
      errors({
        email: '',
        password: 'short',
        confirmPassword: 'different',
      }),
    ).toEqual({
      email: 'validation.emailRequired',
      password: 'validation.passwordTooShort',
      confirmPassword: 'validation.passwordsMismatch',
    });
  });
});
