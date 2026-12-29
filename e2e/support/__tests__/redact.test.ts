import { redactSecrets } from '../redact';

describe('redactSecrets', () => {
  const secrets = ['athlete@example.test', 'pa$$ "word"\\1', 'key-123'];

  it('masks the test email, the password and the key wherever a line holds them', () => {
    expect(
      redactSecrets(
        'fill athlete@example.test then pa$$ "word"\\1, key key-123',
        secrets,
      ),
    ).toBe('fill <email> then <secret>, key <secret>');
  });

  it('masks a secret written as JSON, as a report or trace shows it', () => {
    expect(
      redactSecrets(JSON.stringify({ password: 'pa$$ "word"\\1' }), secrets),
    ).toBe('{"password":"<secret>"}');
  });

  it('masks any other email address too', () => {
    expect(redactSecrets('signed in as someone.else+e2e@mail.test', [])).toBe(
      'signed in as <email>',
    );
  });

  it('ignores an empty secret, which would otherwise mask every gap', () => {
    expect(redactSecrets('Home shows', ['', 'key-123'])).toBe('Home shows');
  });
});
