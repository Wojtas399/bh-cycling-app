import { type FitnessRange, fitnessRangeWindow } from './fitness';
import {
  type SpokenDurationWords,
  formatDuration,
  formatSpokenDuration,
} from './formatDuration';
import type {
  IntervalsField,
  IntervalsWellnessDay,
  Seconds,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import type { LocalDateString } from './localDate';
import { type WeightDateLabels, formatWeightDate } from './weight';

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

export interface WellnessReadoutWords {
  dates: WeightDateLabels;
  spokenDuration: SpokenDurationWords;
  sectionTitles: Record<WellnessSectionKey, string>;
  noData: string;
  spokenLatest: (latest: {
    section: string;
    value: string;
    date: string;
  }) => string;
  spokenAverage: (average: string) => string;
}

export interface WellnessSectionText {
  title: string;
  latest: { date: string; value: string } | null;
  average: string | null;
  accessibilityLabel: string;
}

export function formatWellnessSection(
  { key, latest, average }: WellnessSection,
  today: LocalDateString,
  words: WellnessReadoutWords,
): WellnessSectionText {
  const title = words.sectionTitles[key];

  if (latest === null) {
    return {
      title,
      latest: null,
      average: null,
      accessibilityLabel: `${title}. ${words.noData}`,
    };
  }

  const spoken = (seconds: number) =>
    formatSpokenDuration(seconds, words.spokenDuration);
  const date = formatWeightDate(latest.date, today, words.dates);
  const spokenLatest = words.spokenLatest({
    section: title,
    value: spoken(latest.value),
    date,
  });

  return {
    title,
    latest: { date, value: formatDuration(latest.value) },
    average: average === null ? null : formatDuration(average),
    accessibilityLabel:
      average === null
        ? spokenLatest
        : `${spokenLatest}. ${words.spokenAverage(spoken(average))}`,
  };
}
