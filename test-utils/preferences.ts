import type { Preferences } from '@/hooks/usePreferences';

export function preferences(overrides: Partial<Preferences> = {}): Preferences {
  return {
    loading: false,
    weightEnabled: false,
    wellnessEnabled: true,
    declinedHealthDataConsentVersion: null,
    setWeightEnabled: jest.fn(),
    setWellnessEnabled: jest.fn(),
    declineHealthDataConsent: jest.fn(),
    ...overrides,
  };
}
