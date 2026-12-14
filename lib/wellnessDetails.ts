import { type FitnessRange, fitnessRangeWindow } from './fitness';
import type {
  IntervalsField,
  IntervalsWellnessDay,
  Seconds,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import type { LocalDateString } from './localDate';

export const WELLNESS_DETAILS_FIELDS: readonly IntervalsField<IntervalsWellnessDay>[] =
  ['id', 'readiness', 'sleepSecs', 'sleepScore', 'hrv', 'hrvSDNN', 'restingHR'];

export const WELLNESS_DETAILS_OPENING_RANGE: FitnessRange = '6w';

export interface WellnessDay {
  date: LocalDateString;
  sleepSeconds: Seconds | null;
}

export function toWellnessDays(rows: IntervalsWellnessDay[]): WellnessDay[] {
  return rows.map(({ id, sleepSecs }) => ({
    date: id,
    sleepSeconds: isFiniteNumber(sleepSecs) ? sleepSecs : null,
  }));
}

export type WellnessSectionKey = 'sleep';

export interface WellnessValue {
  date: LocalDateString;
  value: number;
}

export interface WellnessSection {
  key: WellnessSectionKey;
  days: WellnessValue[];
  latest: WellnessValue | null;
  average: number | null;
}

export function wellnessSections(
  year: WellnessDay[],
  range: FitnessRange,
  today: LocalDateString,
): WellnessSection[] {
  const { oldest, newest } = fitnessRangeWindow(today, range);
  const inDateOrder = year
    .filter(({ date }) => date >= oldest && date <= newest)
    .sort((a, b) => a.date.localeCompare(b.date));

  return [
    section(
      'sleep',
      inDateOrder.flatMap(({ date, sleepSeconds }) =>
        sleepSeconds === null ? [] : [{ date, value: sleepSeconds }],
      ),
    ),
  ];
}

function section(
  key: WellnessSectionKey,
  days: WellnessValue[],
): WellnessSection {
  return {
    key,
    days,
    latest: days[days.length - 1] ?? null,
    average: averageOfTwoOrMore(days),
  };
}

function averageOfTwoOrMore(days: WellnessValue[]): number | null {
  if (days.length < 2) return null;

  return days.reduce((sum, { value }) => sum + value, 0) / days.length;
}
