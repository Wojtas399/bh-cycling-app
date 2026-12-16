import { type FitnessRange, fitnessRangeWindow } from './fitness';
import type {
  IntervalsField,
  IntervalsWellnessDay,
  Kilograms,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import { type LocalDateString, daysBetween } from './localDate';
import { type NoteDateLabels, formatDayMonth } from './noteDates';
import type { SparklinePoint } from './sparkline';
import { withPolishDecimalComma } from './withPolishDecimalComma';

export interface WeightMeasurement {
  date: LocalDateString;
  kilograms: Kilograms;
}

export const WEIGHT_FIELDS: readonly IntervalsField<IntervalsWellnessDay>[] = [
  'id',
  'weight',
];

export function toWeightMeasurements(
  rows: IntervalsWellnessDay[],
): WeightMeasurement[] {
  return rows.flatMap(({ id, weight }) =>
    isFiniteNumber(weight) ? [{ date: id, kilograms: weight }] : [],
  );
}

export function weightReadWindow(today: LocalDateString): {
  oldest: LocalDateString;
  newest: LocalDateString;
} {
  return fitnessRangeWindow(today, '1y');
}

export function latestWeight(
  measurements: WeightMeasurement[],
  today: LocalDateString,
): WeightMeasurement | null {
  const { oldest, newest } = weightReadWindow(today);

  return measurements.reduce<WeightMeasurement | null>(
    (latest, measurement) => {
      const inLastYear =
        measurement.date >= oldest && measurement.date <= newest;
      const later = latest === null || measurement.date > latest.date;

      return inLastYear && later ? measurement : latest;
    },
    null,
  );
}

export function weightsInRange(
  measurements: WeightMeasurement[],
  range: FitnessRange,
  today: LocalDateString,
): WeightMeasurement[] {
  const { oldest, newest } = fitnessRangeWindow(today, range);

  return measurements
    .filter(({ date }) => date >= oldest && date <= newest)
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function averageWeight(
  inDateOrder: WeightMeasurement[],
): Kilograms | null {
  if (inDateOrder.length < 2) return null;

  const total = inDateOrder.reduce((sum, { kilograms }) => sum + kilograms, 0);

  return toShownTenths(total / inDateOrder.length) / 10;
}

export const RECENT_WEIGHT_RANGE: FitnessRange = '6w';

export interface WeightTrend {
  points: SparklinePoint[];
  average: Kilograms;
}

export function recentWeightTrend(
  measurements: WeightMeasurement[],
  today: LocalDateString,
): WeightTrend | null {
  const inDateOrder = weightsInRange(measurements, RECENT_WEIGHT_RANGE, today);
  const average = averageWeight(inDateOrder);

  if (average === null) return null;

  const { oldest } = fitnessRangeWindow(today, RECENT_WEIGHT_RANGE);
  const windowDays = daysBetween(oldest, today);

  return {
    points: inDateOrder.map(({ date, kilograms }) => ({
      at: daysBetween(oldest, date) / windowDays,
      value: kilograms,
    })),
    average,
  };
}

function toShownTenths(kilograms: Kilograms): number {
  return Math.round(kilograms * 10);
}

export function weightReadout(
  inDateOrder: WeightMeasurement[],
  touchedIndex: number | null,
): WeightMeasurement {
  const latest = inDateOrder[inDateOrder.length - 1];

  return (
    (touchedIndex === null ? undefined : inDateOrder[touchedIndex]) ?? latest
  );
}

export function formatWeight(kilograms: Kilograms): string {
  return `${withPolishDecimalComma(kilograms, 1)} kg`;
}

export interface WeightDateLabels extends Pick<NoteDateLabels, 'monthsShort'> {
  today: string;
  yesterday: string;
}

export function formatWeightDate(
  date: LocalDateString,
  today: LocalDateString,
  labels: WeightDateLabels,
): string {
  switch (daysBetween(date, today)) {
    case 0:
      return labels.today;
    case 1:
      return labels.yesterday;
    default:
      return formatDayMonth(date, today, labels.monthsShort);
  }
}

export interface WeightReadoutText {
  date: string;
  weight: string;
  average: string | null;
}

export function formatWeightReadout(
  { date, kilograms }: WeightMeasurement,
  average: Kilograms | null,
  today: LocalDateString,
  labels: WeightDateLabels,
): WeightReadoutText {
  return {
    date: formatWeightDate(date, today, labels),
    weight: formatWeight(kilograms),
    average: average === null ? null : formatWeight(average),
  };
}

const ENTERED_WEIGHT = /^\d+([.,]\d)?$/;

export function parseEnteredWeight(text: string): Kilograms | null {
  const trimmed = text.trim();

  return ENTERED_WEIGHT.test(trimmed)
    ? Number(trimmed.replace(',', '.'))
    : null;
}

export const MIN_ENTERED_WEIGHT: Kilograms = 20;

export const MAX_ENTERED_WEIGHT: Kilograms = 300;

export function isEnterableWeight(kilograms: Kilograms): boolean {
  return kilograms >= MIN_ENTERED_WEIGHT && kilograms <= MAX_ENTERED_WEIGHT;
}

export function measurementOn(
  measurements: WeightMeasurement[] | undefined,
  day: LocalDateString,
): WeightMeasurement | null {
  return measurements?.find(({ date }) => date === day) ?? null;
}

const ENTERED_DECIMALS = 1;

function formatEnteredWeight(kilograms: Kilograms): string {
  return withPolishDecimalComma(kilograms, ENTERED_DECIMALS);
}

export function weightEntryPrefill(
  measurements: WeightMeasurement[] | undefined,
  day: LocalDateString,
): string {
  const measurement = measurementOn(measurements, day);

  return measurement ? formatEnteredWeight(measurement.kilograms) : '';
}

export function weightEntryPlaceholder(
  measurements: WeightMeasurement[] | undefined,
  today: LocalDateString,
): string | null {
  const latest = measurements && latestWeight(measurements, today);

  return latest ? formatEnteredWeight(latest.kilograms) : null;
}

export function changesStoredWeight(
  text: string,
  stored: Kilograms | null,
): boolean {
  const kilograms = parseEnteredWeight(text);

  return (
    text.trim() !== '' &&
    (kilograms === null ||
      stored === null ||
      kilograms !== asTheFieldShows(stored))
  );
}

function asTheFieldShows(kilograms: Kilograms): Kilograms {
  return Number(kilograms.toFixed(ENTERED_DECIMALS));
}
