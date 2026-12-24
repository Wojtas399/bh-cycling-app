import type { IntervalsActivity } from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';

export type ComplianceBand = 'green' | 'orange' | 'red';

export function complianceBand(value: number): ComplianceBand {
  if (value >= 80 && value <= 120) return 'green';

  if (value >= 50 && value <= 150) return 'orange';

  return 'red';
}

export function activityCompliance(
  activity: Pick<IntervalsActivity, 'compliance'>,
): number | null {
  const { compliance } = activity;

  return isFiniteNumber(compliance) && compliance >= 0 ? compliance : null;
}
