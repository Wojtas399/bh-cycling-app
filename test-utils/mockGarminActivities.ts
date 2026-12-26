import {
  type GarminActivitiesRead,
  useGarminActivities,
  useGarminActivitiesRead,
} from '@/hooks/useGarminActivities';
import type { GarminActivity } from '@/lib/garminMatching';

jest.mock('@/hooks/useGarminActivities', () => ({
  useGarminActivities: jest.fn(),
  useGarminActivitiesRead: jest.fn(),
}));

const NO_GARMIN_ACTIVITIES: readonly GarminActivity[] = [];

function mockGarminRead(read: GarminActivitiesRead): void {
  jest.mocked(useGarminActivities).mockReturnValue(read.activities);
  jest.mocked(useGarminActivitiesRead).mockReturnValue(read);
}

beforeEach(() => {
  mockGarminRead({ settled: true, activities: NO_GARMIN_ACTIVITIES });
});

export function showGarminActivities(
  activities: readonly GarminActivity[],
): void {
  mockGarminRead({ settled: true, activities });
}

export function garminActivitiesNotSettled(): void {
  mockGarminRead({ settled: false, activities: NO_GARMIN_ACTIVITIES });
}

export function garminActivityRanges(): unknown[] {
  return [
    ...jest.mocked(useGarminActivities).mock.calls,
    ...jest.mocked(useGarminActivitiesRead).mock.calls,
  ].map(([range]) => range);
}
