import { useGarminWellness } from '@/hooks/useGarminWellness';
import type { GarminWellnessDay } from '@/lib/garminWellness';

jest.mock('@/hooks/useGarminWellness', () => ({
  useGarminWellness: jest.fn(),
}));

const NO_GARMIN_WELLNESS: readonly GarminWellnessDay[] = [];

beforeEach(() => {
  jest.mocked(useGarminWellness).mockReturnValue(NO_GARMIN_WELLNESS);
});

export function showGarminWellness(days: readonly GarminWellnessDay[]): void {
  jest.mocked(useGarminWellness).mockReturnValue(days);
}

export function garminWellnessRanges(): unknown[] {
  return jest.mocked(useGarminWellness).mock.calls.map(([range]) => range);
}
