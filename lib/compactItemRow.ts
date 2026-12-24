import type { CalendarItem, UnplannedActivity } from './calendarItems';
import { shownCompliance } from './compliance';
import type { Race, RacePriority } from './races';
import {
  type WithheldActivityRef,
  type WithheldActivityWords,
  withheldActivityFacts,
} from './withheldActivity';
import type { WorkoutBlock } from './workoutProfile';
import type { CalendarWorkout, WorkoutStatus } from './workoutStatus';

export type CompactItemDisplay =
  | {
      kind: 'workout';
      status: WorkoutStatus;
      blocks: WorkoutBlock[];
      compliance?: number;
    }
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

export interface CompactItemRowWords {
  withheldActivity: WithheldActivityWords;
  itemKind: {
    workout: (status: WorkoutStatus) => string;
    activity: string;
    race: (priority: RacePriority, paired: boolean) => string;
  };
  compliance: (percent: string) => string;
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
  const shown = figures(facts, words.figures.shown);

  return {
    display,
    title,
    ...(garminDevice !== undefined && { garminDevice }),
    ...(shown.length > 0 && { figures: shown.join(' · ') }),
    label: [
      kindPhrase(display, words.itemKind),
      title,
      ...(garminDevice === undefined ? [] : [garminDevice]),
      ...spokenCompliance(display, words.compliance),
      ...figures(facts, words.figures.spoken),
    ].join(', '),
    press,
  };
}

interface Figures {
  durationSeconds?: number;
  load?: number;
  withheldFacts?: string[];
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
          withheldFacts: withheldActivityFacts(
            activity,
            withheldActivityWords.noData,
          ),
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
          ...(workout.compliance !== undefined && {
            compliance: workout.compliance,
          }),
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
  { durationSeconds, load, withheldFacts }: Figures,
  words: FigureWords,
) {
  if (withheldFacts !== undefined) return withheldFacts;

  return [
    ...(durationSeconds === undefined ? [] : [words.duration(durationSeconds)]),
    ...(load === undefined ? [] : [words.load(load)]),
  ];
}

function spokenCompliance(
  display: CompactItemDisplay,
  words: CompactItemRowWords['compliance'],
): string[] {
  if (display.kind !== 'workout' || display.compliance === undefined) return [];

  return [words(shownCompliance(display.compliance).text)];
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
