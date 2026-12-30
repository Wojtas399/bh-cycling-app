export function intervalsIntegrationDocPath(uid: string): string {
  return `users/${uid}/integrations/intervals`;
}

export function healthDataConsentDocPath(uid: string): string {
  return `users/${uid}/consents/healthData`;
}

export function preferencesDocPath(uid: string): string {
  return `users/${uid}/preferences/features`;
}

export function garminConnectionDocPath(uid: string): string {
  return `users/${uid}/integrations/garmin`;
}

export const GARMIN_FEATURE_SWITCH_DOC_PATH = 'config/garminConnection';

export function garminActivitiesCollectionPath(uid: string): string {
  return `users/${uid}/garminActivities`;
}

export function garminWellnessCollectionPath(uid: string): string {
  return `users/${uid}/garminWellness`;
}
