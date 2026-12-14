import type { IntervalsActivity } from './intervalsApi';

export type SharedActivity = IntervalsActivity & { name: string; type: string };

export type SourceLabel = 'strava' | 'garminConnect' | 'other';

export function isWithheldActivity(activity: IntervalsActivity): boolean {
  return !isSharedActivity(activity);
}

export function isSharedActivity(
  activity: IntervalsActivity,
): activity is SharedActivity {
  return activity.name != null && activity.type != null;
}

export function sourceLabel(source: string | undefined): SourceLabel {
  switch (source) {
    case 'STRAVA':
      return 'strava';
    case 'GARMIN_CONNECT':
      return 'garminConnect';
    default:
      return 'other';
  }
}

export function stravaActivityUrl({
  id,
  source,
}: Pick<IntervalsActivity, 'id' | 'source'>): string | null {
  return source === 'STRAVA' ? `https://www.strava.com/activities/${id}` : null;
}

export interface WithheldActivityRef {
  id: string;
  source: SourceLabel;
}

export type WithheldActivityHelp =
  | { kind: 'viewOnStrava'; url: string }
  | { kind: 'uploadOriginalFile'; intervalsUrl: string };

const INTERVALS_URL = 'https://intervals.icu';

export function withheldActivityHelp({
  id,
  source,
}: WithheldActivityRef): WithheldActivityHelp[] {
  return [
    ...(source === 'strava'
      ? [
          {
            kind: 'viewOnStrava' as const,
            url: `https://www.strava.com/activities/${id}`,
          },
        ]
      : []),
    { kind: 'uploadOriginalFile', intervalsUrl: INTERVALS_URL },
  ];
}
