export function intervalsIntegrationDocPath(uid: string): string {
  return `users/${uid}/integrations/intervals`;
}

export function healthDataConsentDocPath(uid: string): string {
  return `users/${uid}/consents/healthData`;
}

export function endedSessionsDocPath(uid: string): string {
  return `users/${uid}/security/endedSessions`;
}
