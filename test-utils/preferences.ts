import type { Preferences } from '@/hooks/usePreferences';

export function preferences(overrides: Partial<Preferences> = {}): Preferences {
  return {
    loading: false,
    weightEnabled: false,
    wellnessEnabled: true,
    setWeightEnabled: jest.fn(),
    setWellnessEnabled: jest.fn(),
    ...overrides,
  };
}
