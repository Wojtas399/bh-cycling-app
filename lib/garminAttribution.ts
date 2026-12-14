import type { IntervalsActivity } from './intervalsApi';
import { isWithheldActivity } from './withheldActivity';

const GARMIN_DEVICE_NAME = /garmin/i;

export function garminDevice(activity: IntervalsActivity): string | null {
  const { device_name } = activity;

  return device_name !== undefined &&
    GARMIN_DEVICE_NAME.test(device_name) &&
    !isWithheldActivity(activity)
    ? device_name
    : null;
}
