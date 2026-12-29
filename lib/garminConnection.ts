import type { LocalDateString } from './localDate';
import { type MonthNamesFromJanuary, formatDayMonth } from './noteDates';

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

export type ShownGarminRow = Exclude<GarminRow, { kind: 'hidden' }>;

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

export type GarminReadGate = 'deciding' | 'open' | 'closed';

export interface GarminReadConsent {
  loading: boolean;
  hasCurrentRecord: boolean;
}

export function garminReadGate(
  consent: GarminReadConsent,
  connection: GarminConnection,
): GarminReadGate {
  if (consent.loading || connection.status === 'loading') return 'deciding';

  return consent.hasCurrentRecord && connection.status === 'connected'
    ? 'open'
    : 'closed';
}

export interface GarminRowSubtitleText {
  needsIntervals: string;
  notConnected: string;
  endedInGarmin: string;
  partialPermissions: string;
  connectedOn: (date: string) => string;
}

export function garminRowSubtitle(
  row: GarminRow,
  text: GarminRowSubtitleText,
  today: LocalDateString,
  monthsShort: MonthNamesFromJanuary,
): string | undefined {
  switch (row.kind) {
    case 'hidden':
      return undefined;
    case 'needsIntervals':
      return text.needsIntervals;
    case 'notConnected':
      return text.notConnected;
    case 'endedInGarmin':
      return text.endedInGarmin;
    case 'connected': {
      const connected = text.connectedOn(
        formatDayMonth(row.connectedOn, today, monthsShort),
      );

      return row.partialPermissions
        ? `${connected}\n${text.partialPermissions}`
        : connected;
    }
  }
}
