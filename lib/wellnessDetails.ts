import { type FitnessRange, fitnessRangeWindow } from './fitness';
import {
  type SpokenDurationWords,
  formatDuration,
  formatSpokenDuration,
} from './formatDuration';
import { formatHeartRate } from './formatWorkoutMetric';
import type {
  Bpm,
  IntervalsField,
  IntervalsWellnessDay,
  Milliseconds,
  Seconds,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import {
  type LocalDateString,
  addDays,
  fromLocalDateString,
  startOfWeek,
  toLocalDateString,
} from './localDate';
import { formatDayMonth } from './noteDates';
import { type RelativeDayLabels, formatRelativeDay } from './relativeDay';

export const WELLNESS_DETAILS_FIELDS: readonly IntervalsField<IntervalsWellnessDay>[] =
  ['id', 'readiness', 'sleepSecs', 'sleepScore', 'hrv', 'hrvSDNN', 'restingHR'];

export const WELLNESS_DETAILS_OPENING_RANGE: FitnessRange = '6w';

export interface WellnessDay {
  date: LocalDateString;
  readiness: number | null;
  sleepSeconds: Seconds | null;
  sleepScore: number | null;
  hrvRmssd: Milliseconds | null;
  hrvSdnn: Milliseconds | null;
  restingHeartRate: Bpm | null;
}

export function toWellnessDays(rows: IntervalsWellnessDay[]): WellnessDay[] {
  return rows.map(row => ({
    date: row.id,
    readiness: finiteOrNull(row.readiness),
    sleepSeconds: finiteOrNull(row.sleepSecs),
    sleepScore: finiteOrNull(row.sleepScore),
    hrvRmssd: finiteOrNull(row.hrv),
    hrvSdnn: finiteOrNull(row.hrvSDNN),
    restingHeartRate: finiteOrNull(row.restingHR),
  }));
}

function finiteOrNull(value: number | null | undefined): number | null {
  return isFiniteNumber(value) ? value : null;
}

export type WellnessSectionKey =
  | 'readiness'
  | 'sleep'
  | 'sleepScore'
  | 'hrv'
  | 'restingHr';

export type HrvKind = 'rmssd' | 'sdnn';

export interface WellnessValue {
  date: LocalDateString;
  value: number;
}

interface WellnessSeries {
  days: WellnessValue[];
  latest: WellnessValue | null;
  average: number | null;
}

export interface WellnessWeek {
  firstDay: LocalDateString;
  lastDay: LocalDateString;
  average: number;
}

export type WellnessSection =
  | ({ key: Exclude<WellnessSectionKey, 'hrv' | 'sleep'> } & WellnessSeries)
  | ({ key: 'sleep'; weeks: WellnessWeek[] | null } & WellnessSeries)
  | ({ key: 'hrv'; kind: HrvKind | null } & WellnessSeries);

export function wellnessSections(
  year: WellnessDay[],
  range: FitnessRange,
  today: LocalDateString,
): WellnessSection[] {
  const { oldest, newest } = fitnessRangeWindow(today, range);
  const inDateOrder = year
    .filter(({ date }) => date >= oldest && date <= newest)
    .sort((a, b) => a.date.localeCompare(b.date));

  const hrvKind = latestHrvKind(year);
  const window = { oldest, newest };
  const valuesOf = (pick: (day: WellnessDay) => number | null) =>
    inDateOrder.flatMap(day => {
      const value = pick(day);

      return value === null ? [] : [{ date: day.date, value }];
    });

  return [
    { key: 'readiness', ...series(valuesOf(day => day.readiness)) },
    sleepSection(
      valuesOf(day => day.sleepSeconds),
      range === '1y' ? window : null,
    ),
    { key: 'sleepScore', ...series(valuesOf(day => day.sleepScore)) },
    {
      key: 'hrv',
      kind: hrvKind,
      ...series(
        valuesOf(day => (hrvKind === 'sdnn' ? day.hrvSdnn : day.hrvRmssd)),
      ),
    },
    { key: 'restingHr', ...series(valuesOf(day => day.restingHeartRate)) },
  ];
}

interface RangeWindow {
  oldest: LocalDateString;
  newest: LocalDateString;
}

function sleepSection(
  nights: WellnessValue[],
  weeklyIn: RangeWindow | null,
): WellnessSection {
  return {
    key: 'sleep',
    weeks: weeklyIn && weeklyAverages(nights, weeklyIn),
    ...series(nights),
  };
}

function weeklyAverages(
  nights: WellnessValue[],
  window: RangeWindow,
): WellnessWeek[] {
  const weeks = new Map<
    LocalDateString,
    { lastDay: LocalDateString; values: number[] }
  >();

  for (const { date, value } of nights) {
    const { firstDay, lastDay } = weekAround(date, window);
    const week = weeks.get(firstDay) ?? { lastDay, values: [] };

    weeks.set(firstDay, { lastDay, values: [...week.values, value] });
  }

  return [...weeks].map(([firstDay, { lastDay, values }]) => ({
    firstDay,
    lastDay,
    average: mean(values),
  }));
}

function weekAround(
  day: LocalDateString,
  { oldest, newest }: RangeWindow,
): { firstDay: LocalDateString; lastDay: LocalDateString } {
  const monday = startOfWeek(fromLocalDateString(day));
  const firstDay = toLocalDateString(monday);
  const lastDay = toLocalDateString(addDays(monday, 6));

  return {
    firstDay: firstDay < oldest ? oldest : firstDay,
    lastDay: lastDay > newest ? newest : lastDay,
  };
}

function latestHrvKind(year: WellnessDay[]): HrvKind | null {
  const latest = year
    .filter(day => day.hrvRmssd !== null || day.hrvSdnn !== null)
    .reduce<WellnessDay | null>(
      (later, day) => (later === null || day.date > later.date ? day : later),
      null,
    );

  if (latest === null) return null;

  return latest.hrvRmssd === null ? 'sdnn' : 'rmssd';
}

function series(days: WellnessValue[]): WellnessSeries {
  return {
    days,
    latest: days[days.length - 1] ?? null,
    average: averageOfTwoOrMore(days),
  };
}

function averageOfTwoOrMore(days: WellnessValue[]): number | null {
  if (days.length < 2) return null;

  return mean(days.map(({ value }) => value));
}

function mean(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export interface WellnessHeldReading {
  firstDay: LocalDateString;
  lastDay: LocalDateString;
  value: number | null;
}

export interface WellnessHeld {
  day: LocalDateString;
  readings: Record<WellnessSectionKey, WellnessHeldReading>;
}

export function wellnessHeld(
  sections: WellnessSection[],
  day: LocalDateString,
  range: FitnessRange,
  today: LocalDateString,
): WellnessHeld {
  const sectionOf = (key: WellnessSectionKey) =>
    sections.find(section => section.key === key);
  const readingOf = (key: WellnessSectionKey): WellnessHeldReading => ({
    firstDay: day,
    lastDay: day,
    value: sectionOf(key)?.days.find(({ date }) => date === day)?.value ?? null,
  });
  const sleep = sectionOf('sleep');

  return {
    day,
    readings: {
      readiness: readingOf('readiness'),
      sleep:
        sleep?.key === 'sleep' && sleep.weeks !== null
          ? weekReading(sleep.weeks, day, fitnessRangeWindow(today, range))
          : readingOf('sleep'),
      sleepScore: readingOf('sleepScore'),
      hrv: readingOf('hrv'),
      restingHr: readingOf('restingHr'),
    },
  };
}

function weekReading(
  weeks: WellnessWeek[],
  day: LocalDateString,
  window: RangeWindow,
): WellnessHeldReading {
  const week = weekAround(day, window);

  return {
    ...week,
    value:
      weeks.find(({ firstDay }) => firstDay === week.firstDay)?.average ?? null,
  };
}

export interface WellnessReadoutWords {
  dates: RelativeDayLabels;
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

const HELD_DAY_WITHOUT_VALUE = '—';

export function formatWellnessSection(
  { key, latest, average }: WellnessSection,
  today: LocalDateString,
  words: WellnessReadoutWords,
  held: WellnessHeldReading | null = null,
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

  const format = (value: number) => formatSectionValue(key, value, words);
  const latestDate = formatRelativeDay(latest.date, today, words.dates);
  const spokenLatest = words.spokenLatest({
    section: title,
    value: format(latest.value).spoken,
    date: latestDate,
  });

  return {
    title,
    latest:
      held === null
        ? { date: latestDate, value: format(latest.value).shown }
        : {
            date: formatHeldDays(held, today, words.dates),
            value:
              held.value === null
                ? HELD_DAY_WITHOUT_VALUE
                : format(held.value).shown,
          },
    average: average === null ? null : format(average).shown,
    accessibilityLabel:
      average === null
        ? spokenLatest
        : `${spokenLatest}. ${words.spokenAverage(format(average).spoken)}`,
  };
}

function formatHeldDays(
  { firstDay, lastDay }: WellnessHeldReading,
  today: LocalDateString,
  dates: RelativeDayLabels,
): string {
  if (firstDay === lastDay) return formatRelativeDay(firstDay, today, dates);

  const first = fromLocalDateString(firstDay);
  const last = fromLocalDateString(lastDay);
  const start =
    first.getFullYear() !== last.getFullYear()
      ? formatDayMonth(firstDay, today, dates.monthsShort)
      : first.getMonth() === last.getMonth()
        ? `${first.getDate()}`
        : `${first.getDate()} ${dates.monthsShort[first.getMonth()]}`;

  return `${start} – ${formatDayMonth(lastDay, today, dates.monthsShort)}`;
}

function formatSectionValue(
  key: WellnessSectionKey,
  value: number,
  words: WellnessReadoutWords,
): { shown: string; spoken: string } {
  switch (key) {
    case 'sleep':
      return {
        shown: formatDuration(value),
        spoken: formatSpokenDuration(value, words.spokenDuration),
      };
    case 'readiness':
    case 'sleepScore':
      return shownAsSpoken(`${Math.round(value)}`);
    case 'hrv':
      return shownAsSpoken(`${Math.round(value)} ms`);
    case 'restingHr':
      return shownAsSpoken(formatHeartRate(value));
  }
}

function shownAsSpoken(text: string): { shown: string; spoken: string } {
  return { shown: text, spoken: text };
}
