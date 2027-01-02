import { forgotPasswordSchema } from '../forgotPasswordSchema';
import { firstIssuePerField } from '@/test-utils/schemaIssues';

function errors(input: Record<string, string>) {
  return firstIssuePerField(forgotPasswordSchema, input);
}

describe('forgotPasswordSchema', () => {
  it('rejects a malformed email', () => {
    expect(errors({ email: 'rider@example' })).toEqual({
      email: 'validation.emailInvalid',
    });
  });
});
