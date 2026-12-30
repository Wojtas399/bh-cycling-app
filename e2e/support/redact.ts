const EMAIL = /[^\s"'<>(),;:[\]]+@[^\s"'<>(),;:[\]]+\.[A-Za-z]{2,}/g;

function maskOf(secret: string): string {
  return new RegExp(`^${EMAIL.source}$`).test(secret) ? '<email>' : '<secret>';
}

function writtenForms(secret: string): string[] {
  return [secret, JSON.stringify(secret).slice(1, -1)];
}

export function redactSecrets(
  line: string,
  secrets: readonly string[],
): string {
  const masked = secrets
    .filter(secret => secret !== '')
    .flatMap(secret =>
      writtenForms(secret).map(form => ({ form, mask: maskOf(secret) })),
    )
    .sort((a, b) => b.form.length - a.form.length)
    .reduce((text, { form, mask }) => text.split(form).join(mask), line);

  return masked.replace(EMAIL, '<email>');
}
