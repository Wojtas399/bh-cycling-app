import { type GarminRow, canConnectGarmin } from './garminConnection';
import type { IntervalsActivity } from './intervalsApi';
import { type LocalTimeString, formatLocalTime } from './localDateTime';

export type SharedActivity = IntervalsActivity & { name: string; type: string };

export type SourceKind = 'strava' | 'garminConnect' | 'other';

type NamedActivityFields = Pick<IntervalsActivity, 'name' | 'type'>;

export function isWithheldActivity(activity: NamedActivityFields): boolean {
  return !isSharedActivity(activity);
}

export function isSharedActivity<Activity extends NamedActivityFields>(
  activity: Activity,
): activity is Activity & { name: string; type: string } {
  return activity.name != null && activity.type != null;
}

export function sourceKind(source: string | undefined): SourceKind {
  switch (source) {
    case 'STRAVA':
      return 'strava';
    case 'GARMIN_CONNECT':
      return 'garminConnect';
    default:
      return 'other';
  }
}

export interface WithheldActivity {
  isWithheldActivity: true;
  id: string;
  source: SourceKind;
  startTime: LocalTimeString;
}

export type WithheldActivityRef = Pick<WithheldActivity, 'id' | 'source'>;

export function toWithheldActivity({
  id,
  source,
  start_date_local,
}: Pick<
  IntervalsActivity,
  'id' | 'source' | 'start_date_local'
>): WithheldActivity {
  return {
    isWithheldActivity: true,
    id,
    source: sourceKind(source),
    startTime: formatLocalTime(start_date_local),
  };
}

export interface WithheldActivityWords {
  title: (source: SourceKind) => string;
  noData: string;
}

export function withheldActivityFacts(
  { startTime }: Pick<WithheldActivity, 'startTime'>,
  noData: string,
): string[] {
  return [startTime, noData];
}

export interface WithheldActivityText {
  title: string;
  facts: string;
}

export function withheldActivityText(
  activity: Pick<WithheldActivity, 'source' | 'startTime'>,
  { title, noData }: WithheldActivityWords,
): WithheldActivityText {
  return {
    title: title(activity.source),
    facts: withheldActivityFacts(activity, noData).join(' · '),
  };
}

export type WithheldActivityHelp =
  | { kind: 'viewOnStrava'; url: string }
  | { kind: 'uploadOriginalFile'; intervalsUrl: string }
  | { kind: 'connectGarmin' };

const INTERVALS_URL = 'https://intervals.icu';

export function withheldActivityHelp(
  { id, source }: WithheldActivityRef,
  garmin: GarminRow,
): WithheldActivityHelp[] {
  const upload: WithheldActivityHelp = {
    kind: 'uploadOriginalFile',
    intervalsUrl: INTERVALS_URL,
  };

  switch (source) {
    case 'strava':
      return [
        {
          kind: 'viewOnStrava',
          url: `https://www.strava.com/activities/${id}`,
        },
        upload,
      ];
    case 'garminConnect':
      return canConnectGarmin(garmin)
        ? [upload, { kind: 'connectGarmin' }]
        : [upload];
    case 'other':
      return [upload];
  }
}
