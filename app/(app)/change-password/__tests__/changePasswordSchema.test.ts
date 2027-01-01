import { changePasswordSchema } from '../changePasswordSchema';
import { firstIssuePerField } from '@/test-utils/schemaIssues';
import * as v from 'valibot';

function errors(input: Record<string, string>) {
  return firstIssuePerField(changePasswordSchema, input);
}

describe('changePasswordSchema', () => {
  it('requires all three fields', () => {
    expect(
      errors({ currentPassword: '', newPassword: '', confirmPassword: '' }),
    ).toEqual({
      currentPassword: 'changePassword.validation.currentPasswordRequired',
      newPassword: 'changePassword.validation.newPasswordRequired',
      confirmPassword: 'changePassword.validation.confirmPasswordRequired',
    });
  });

  it('rejects a new password shorter than the minimum length', () => {
    expect(
      errors({
        currentPassword: 'old-password',
        newPassword: '1234567',
        confirmPassword: '1234567',
      }),
    ).toEqual({ newPassword: 'validation.passwordTooShort' });
  });

  it('rejects a new password equal to the current one', () => {
    expect(
      errors({
        currentPassword: 'same-password',
        newPassword: 'same-password',
        confirmPassword: 'same-password',
      }),
    ).toEqual({
      newPassword: 'changePassword.validation.newPasswordSameAsCurrent',
    });
  });

  it('rejects a confirmation that does not match', () => {
    expect(
      errors({
        currentPassword: 'old-password',
        newPassword: 'new-password-1',
        confirmPassword: 'new-password-2',
      }),
    ).toEqual({ confirmPassword: 'validation.passwordsMismatch' });
  });

  it('compares the passwords exactly, without trimming', () => {
    expect(
      errors({
        currentPassword: 'old-password',
        newPassword: 'new-password-1',
        confirmPassword: 'new-password-1 ',
      }),
    ).toEqual({ confirmPassword: 'validation.passwordsMismatch' });
  });

  it('leaves an empty confirmation to its own required error', () => {
    expect(
      errors({
        currentPassword: 'old-password',
        newPassword: 'new-password-1',
        confirmPassword: '',
      }),
    ).toEqual({
      confirmPassword: 'changePassword.validation.confirmPasswordRequired',
    });
  });

  it('shows the mismatch even while the other fields have their own errors', () => {
    expect(
      errors({
        currentPassword: '',
        newPassword: 'short',
        confirmPassword: 'different',
      }),
    ).toEqual({
      currentPassword: 'changePassword.validation.currentPasswordRequired',
      newPassword: 'validation.passwordTooShort',
      confirmPassword: 'validation.passwordsMismatch',
    });
  });

  it("shows each field's own issue before the cross-field ones", () => {
    expect(
      errors({
        currentPassword: 'short',
        newPassword: 'short',
        confirmPassword: '',
      }),
    ).toEqual({
      newPassword: 'validation.passwordTooShort',
      confirmPassword: 'changePassword.validation.confirmPasswordRequired',
    });
  });

  it('accepts a valid form and does not trim passwords', () => {
    const result = v.safeParse(changePasswordSchema, {
      currentPassword: ' old ',
      newPassword: ' new-password-1',
      confirmPassword: ' new-password-1',
    });

    expect(result.success).toBe(true);
    expect(result.output).toEqual({
      currentPassword: ' old ',
      newPassword: ' new-password-1',
      confirmPassword: ' new-password-1',
    });
  });
});
