import { readIntervalsBody } from './intervalsJson';
import type { GarminActivity } from '@/lib/garminMatching';
import type { IntervalsActivity } from '@/lib/intervalsApi';
import type { LocalDateTimeString } from '@/lib/localDateTime';

export function garminActivity(
  overrides: Partial<GarminActivity> = {},
): GarminActivity {
  return {
    id: '25085818414',
    startDateLocal: '2026-12-26T08:30:12',
    sport: 'Ride',
    name: 'Kampinos gravel',
    deviceName: 'Garmin Edge 540',
    movingTimeSeconds: 5400,
    distanceMeters: 48_200,
    ...overrides,
  };
}

export function withheldGarminConnectActivity(
  startDateLocal: LocalDateTimeString,
  fields: Partial<IntervalsActivity> = {},
): IntervalsActivity {
  return readIntervalsBody<IntervalsActivity>({
    id: 'i90001',
    start_date_local: startDateLocal,
    source: 'GARMIN_CONNECT',
    ...fields,
  });
}
