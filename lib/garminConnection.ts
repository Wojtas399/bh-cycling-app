import type { LocalDateString } from './localDate';

export type GarminConnection =
  | { status: 'loading' }
  | { status: 'notConnected' }
  | {
      status: 'connected';
      connectedOn: LocalDateString;
      partialPermissions: boolean;
    }
  | { status: 'endedInGarmin' };

export interface GarminFeatureSwitch {
  loading: boolean;
  enabled: boolean;
}

export interface IntervalsConnectionStatus {
  loading: boolean;
  isConnected: boolean;
}

export type GarminRow =
  | { kind: 'hidden' }
  | { kind: 'needsIntervals' }
  | { kind: 'notConnected' }
  | {
      kind: 'connected';
      connectedOn: LocalDateString;
      partialPermissions: boolean;
    }
  | { kind: 'endedInGarmin' };

export function garminRow(
  garmin: GarminConnection,
  intervals: IntervalsConnectionStatus,
  featureSwitch: GarminFeatureSwitch,
): GarminRow {
  if (garmin.status === 'connected') {
    return {
      kind: 'connected',
      connectedOn: garmin.connectedOn,
      partialPermissions: garmin.partialPermissions,
    };
  }

  if (
    garmin.status === 'loading' ||
    !featureSwitch.enabled ||
    intervals.loading
  ) {
    return { kind: 'hidden' };
  }

  if (!intervals.isConnected) return { kind: 'needsIntervals' };

  if (garmin.status === 'endedInGarmin') return { kind: 'endedInGarmin' };

  return { kind: 'notConnected' };
}

export function canConnectGarmin(row: GarminRow): boolean {
  return row.kind === 'notConnected' || row.kind === 'endedInGarmin';
}
