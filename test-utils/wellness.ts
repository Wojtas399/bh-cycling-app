import type { GarminWellnessDay } from '@/lib/garminWellness';
import type { WellnessDay } from '@/lib/wellnessDetails';

export function wellnessDay(overrides: Partial<WellnessDay> = {}): WellnessDay {
  return {
    date: '2026-12-26',
    readiness: null,
    sleepSeconds: null,
    sleepScore: null,
    hrvRmssd: null,
    hrvSdnn: null,
    restingHeartRate: null,
    ...overrides,
  };
}

export function garminWellnessDay(
  overrides: Partial<GarminWellnessDay> = {},
): GarminWellnessDay {
  return {
    date: '2026-12-26',
    sleepSeconds: 26_400,
    hrvMilliseconds: 61,
    restingHeartRateBpm: 47,
    ...overrides,
  };
}
