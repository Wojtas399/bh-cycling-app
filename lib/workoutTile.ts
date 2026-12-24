import { shownCompliance } from './compliance';
import { formatDuration } from './formatDuration';
import type { WithheldActivityWords } from './withheldActivity';
import type { CalendarWorkout } from './workoutStatus';

export interface WorkoutTileContent {
  title: string;
  dayLabel?: string;
  garminDevice?: string;
  durationSeconds?: number;
  compliance?: number;
  completedWithWithheldActivity: CalendarWorkout['completedWithWithheldActivity'];
}

export interface WorkoutTileWords {
  compliance: (percent: string) => string;
  withheldActivity: WithheldActivityWords['title'];
}

export function workoutTileLabel(
  {
    title,
    dayLabel,
    garminDevice,
    durationSeconds,
    compliance,
    completedWithWithheldActivity,
  }: WorkoutTileContent,
  words: WorkoutTileWords,
): string {
  return [
    title,
    dayLabel,
    garminDevice,
    durationSeconds === undefined ? undefined : formatDuration(durationSeconds),
    compliance === undefined
      ? undefined
      : words.compliance(shownCompliance(compliance).text),
    completedWithWithheldActivity
      ? words.withheldActivity(completedWithWithheldActivity.source)
      : undefined,
  ]
    .filter(part => part !== undefined)
    .join(', ');
}
