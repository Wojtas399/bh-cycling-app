import { useGarminActivities } from '@/hooks/useGarminActivities';
import type { GarminActivity } from '@/lib/garminMatching';

jest.mock('@/hooks/useGarminActivities', () => ({
  useGarminActivities: jest.fn(),
}));

const NO_GARMIN_ACTIVITIES: readonly GarminActivity[] = [];

beforeEach(() => {
  jest.mocked(useGarminActivities).mockReturnValue(NO_GARMIN_ACTIVITIES);
});

export function showGarminActivities(
  activities: readonly GarminActivity[],
): void {
  jest.mocked(useGarminActivities).mockReturnValue(activities);
}

export function garminActivityRanges(): unknown[] {
  return jest.mocked(useGarminActivities).mock.calls.map(([range]) => range);
}
