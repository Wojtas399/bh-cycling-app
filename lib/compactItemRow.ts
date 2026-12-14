import type { CalendarItem, UnplannedActivity } from './calendarItems';
import type { LocalTimeString } from './localDateTime';
import type { Race, RacePriority } from './races';
import type { SourceKind, WithheldActivityRef } from './withheldActivity';
import type { WorkoutBlock } from './workoutProfile';
import type { CalendarWorkout, WorkoutStatus } from './workoutStatus';

export type CompactItemDisplay =
  | { kind: 'workout'; status: WorkoutStatus; blocks: WorkoutBlock[] }
  | { kind: 'activity' }
  | { kind: 'race'; priority: RacePriority; paired: boolean };

export type ItemPressTarget =
  | { kind: 'workout'; workout: CalendarWorkout }
  | { kind: 'activity'; activity: UnplannedActivity }
  | { kind: 'withheldActivity'; activity: WithheldActivityRef }
  | { kind: 'race'; race: Race };

export interface CompactItemRow {
  display: CompactItemDisplay;
  title: string;
  garminDevice?: string;
  figures?: string;
  label: string;
  press: ItemPressTarget | undefined;
}

export interface FigureWords {
  duration: (seconds: number) => string;
  load: (load: number) => string;
}

export interface WithheldActivityWords {
  title: (source: SourceKind) => string;
  noData: string;
}

export interface CompactItemRowWords {
  withheldActivity: WithheldActivityWords;
  itemKind: {
    workout: (status: WorkoutStatus) => string;
    activity: string;
    race: (priority: RacePriority, paired: boolean) => string;
  };
  figures: { shown: FigureWords; spoken: FigureWords };
}

export function compactItemRow(
  item: CalendarItem,
  words: CompactItemRowWords,
): CompactItemRow {
  const { display, title, garminDevice, press, ...facts } = itemFacts(
    item,
    words.withheldActivity,
  );
  const shown = figures(facts, words.figures.shown, words.withheldActivity);

  return {
    display,
    title,
    ...(garminDevice !== undefined && { garminDevice }),
    ...(shown.length > 0 && { figures: shown.join(' · ') }),
    label: [
      kindPhrase(display, words.itemKind),
      title,
      ...(garminDevice === undefined ? [] : [garminDevice]),
      ...figures(facts, words.figures.spoken, words.withheldActivity),
    ].join(', '),
    press,
  };
}

interface Figures {
  durationSeconds?: number;
  load?: number;
  withheldStartTime?: LocalTimeString;
}

interface ItemFacts extends Figures {
  display: CompactItemDisplay;
  title: string;
  garminDevice?: string;
  press: ItemPressTarget | undefined;
}

function itemFacts(
  item: CalendarItem,
  withheldActivityWords: WithheldActivityWords,
): ItemFacts {
  switch (item.kind) {
    case 'activity': {
      const { activity } = item;

      if (activity.isWithheldActivity) {
        return {
          display: { kind: 'activity' },
          title: withheldActivityWords.title(activity.source),
          press: { kind: 'withheldActivity', activity },
          withheldStartTime: activity.startTime,
        };
      }

      return {
        display: { kind: 'activity' },
        title: activity.name,
        garminDevice: activity.garminDevice,
        press: { kind: 'activity', activity },
        ...durationAndRoundedLoad(activity.durationSeconds, activity.load),
      };
    }
    case 'race': {
      const { race, activity } = item;

      return {
        display: {
          kind: 'race',
          priority: race.priority,
          paired: activity !== undefined,
        },
        title: race.name,
        press: activity
          ? { kind: 'activity', activity }
          : { kind: 'race', race },
        ...(activity
          ? durationAndRoundedLoad(activity.durationSeconds, activity.load)
          : durationAndRoundedLoad(race.durationSeconds)),
      };
    }
    case 'workout': {
      const { workout } = item;

      return {
        display: {
          kind: 'workout',
          status: workout.status,
          blocks: workout.blocks,
        },
        title: workout.name,
        garminDevice: workout.garminDevice,
        press: { kind: 'workout', workout },
        ...durationAndRoundedLoad(workout.durationSeconds),
      };
    }
  }
}

function durationAndRoundedLoad(
  durationSeconds: number | undefined,
  load?: number,
): Figures {
  return {
    ...(durationSeconds !== undefined && { durationSeconds }),
    ...(load !== undefined && { load: Math.round(load) }),
  };
}

function figures(
  { durationSeconds, load, withheldStartTime }: Figures,
  words: FigureWords,
  { noData }: WithheldActivityWords,
) {
  if (withheldStartTime !== undefined) return [withheldStartTime, noData];

  return [
    ...(durationSeconds === undefined ? [] : [words.duration(durationSeconds)]),
    ...(load === undefined ? [] : [words.load(load)]),
  ];
}

function kindPhrase(
  display: CompactItemDisplay,
  words: CompactItemRowWords['itemKind'],
): string {
  switch (display.kind) {
    case 'workout':
      return words.workout(display.status);
    case 'activity':
      return words.activity;
    case 'race':
      return words.race(display.priority, display.paired);
  }
}
