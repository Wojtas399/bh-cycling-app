import { type Preferences, usePreferences } from '@/hooks/usePreferences';

jest.mock('@/hooks/usePreferences', () => ({
  usePreferences: jest.fn(),
}));

function mockPreferences(
  preferences: Omit<Preferences, 'setWeightEnabled'>,
): void {
  jest
    .mocked(usePreferences)
    .mockReturnValue({ ...preferences, setWeightEnabled: jest.fn() });
}

export function turnWeightOn(): void {
  mockPreferences({ loading: false, weightEnabled: true });
}

export function turnWeightOff(): void {
  mockPreferences({ loading: false, weightEnabled: false });
}

export function preferencesLoading(): void {
  mockPreferences({ loading: true, weightEnabled: false });
}
