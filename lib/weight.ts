import { type FitnessRange, fitnessRangeWindow } from './fitness';
import type {
  IntervalsField,
  IntervalsWellnessDay,
  Kilograms,
} from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import {
  type LocalDateString,
  addDays,
  daysBetween,
  fromLocalDateString,
  toLocalDateString,
} from './localDate';
import { type NoteDateLabels, formatDayMonth } from './noteDates';
import { withPolishDecimalComma } from './withPolishDecimalComma';

export interface WeightMeasurement {
  date: LocalDateString;
  kilograms: Kilograms;
}

const WEIGHT_HISTORY_DAYS = 365;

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

export function weightHistoryWindow(today: LocalDateString): {
  oldest: LocalDateString;
  newest: LocalDateString;
} {
  const oldest = addDays(fromLocalDateString(today), 1 - WEIGHT_HISTORY_DAYS);

  return { oldest: toLocalDateString(oldest), newest: today };
}

export function latestWeight(
  measurements: WeightMeasurement[],
  today: LocalDateString,
): WeightMeasurement | null {
  const { oldest, newest } = weightHistoryWindow(today);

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

export function weightChangeInRange(
  inDateOrder: WeightMeasurement[],
): Kilograms | null {
  if (inDateOrder.length < 2) return null;

  const first = inDateOrder[0];
  const last = inDateOrder[inDateOrder.length - 1];

  return (toShownTenths(last.kilograms) - toShownTenths(first.kilograms)) / 10;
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

export function formatWeightChange(kilograms: Kilograms): string {
  return `${kilograms > 0 ? '+' : ''}${formatWeight(kilograms)}`;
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
