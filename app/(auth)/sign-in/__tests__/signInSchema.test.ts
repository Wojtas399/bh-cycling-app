import { signInSchema } from '../signInSchema';
import { firstIssuePerField } from '@/test-utils/schemaIssues';

function errors(input: Record<string, string>) {
  return firstIssuePerField(signInSchema, input);
}

describe('signInSchema', () => {
  it('rejects a malformed email', () => {
    expect(errors({ email: 'rider@example', password: 'password-1' })).toEqual({
      email: 'validation.emailInvalid',
    });
  });
});
