import type { IntervalsActivity, IntervalsField } from './intervalsApi';
import { isWithheldActivity, sourceKind } from './withheldActivity';

const GARMIN_DEVICE_NAME = /garmin/i;

export function isGarminDeviceName(
  deviceName: string | undefined,
): deviceName is string {
  return deviceName !== undefined && GARMIN_DEVICE_NAME.test(deviceName);
}

export function garminDevice(activity: IntervalsActivity): string | null {
  const { device_name } = activity;

  return isGarminDeviceName(device_name) && !isWithheldActivity(activity)
    ? device_name
    : null;
}

export const GARMIN_USE_FIELDS = [
  'id',
  'source',
  'device_name',
] as const satisfies readonly IntervalsField<IntervalsActivity>[];

export type GarminUseActivity = Pick<
  IntervalsActivity,
  (typeof GARMIN_USE_FIELDS)[number]
>;

export function usesGarmin(activities: readonly GarminUseActivity[]): boolean {
  return activities.some(
    ({ source, device_name }) =>
      sourceKind(source) === 'garminConnect' || isGarminDeviceName(device_name),
  );
}
