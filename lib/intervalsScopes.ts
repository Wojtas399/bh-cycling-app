export const CONNECTION_SCOPES = [
  'ACTIVITY:READ',
  'CALENDAR:READ',
  'SETTINGS:READ',
] as const;

export const WELLNESS_READ_SCOPE = 'WELLNESS:READ';

export const WELLNESS_WRITE_SCOPE = 'WELLNESS:WRITE';

export type IntervalsScope =
  | (typeof CONNECTION_SCOPES)[number]
  | typeof WELLNESS_READ_SCOPE
  | typeof WELLNESS_WRITE_SCOPE;

export function asOneCommaSeparatedScope(
  scopes: readonly IntervalsScope[],
): string[] {
  return [scopes.join(',')];
}

export function lacksScope(
  granted: string | null,
  scope: IntervalsScope,
): boolean {
  return granted !== null && !includesScope(granted, scope);
}

export function grantsScope(
  granted: string | null,
  scope: IntervalsScope,
): boolean {
  return granted !== null && includesScope(granted, scope);
}

function includesScope(granted: string, scope: IntervalsScope): boolean {
  const grantedScopes = granted.split(/[\s,]+/);

  return scopesThatGrant(scope).some(grantedScope =>
    grantedScopes.includes(grantedScope),
  );
}

function scopesThatGrant(scope: IntervalsScope): string[] {
  return scope.endsWith(':READ')
    ? [scope, scope.replace(/:READ$/, ':WRITE')]
    : [scope];
}
