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

export function latestWeight(
  measurements: WeightMeasurement[],
  today: LocalDateString,
): WeightMeasurement | null {
  const { oldest, newest } = fitnessRangeWindow(today, '1y');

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

  if (inDateOrder.length < 2) return null;

  const { oldest } = fitnessRangeWindow(today, RECENT_WEIGHT_RANGE);
  const windowDays = daysBetween(oldest, today);
  const total = inDateOrder.reduce((sum, { kilograms }) => sum + kilograms, 0);

  return {
    points: inDateOrder.map(({ date, kilograms }) => ({
      at: daysBetween(oldest, date) / windowDays,
      value: kilograms,
    })),
    average: toShownTenths(total / inDateOrder.length) / 10,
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

export interface WeightReadoutText {
  date: string;
  weight: string;
  change: string | null;
}

export function formatWeightReadout(
  { date, kilograms }: WeightMeasurement,
  change: Kilograms | null,
  today: LocalDateString,
  labels: WeightDateLabels,
): WeightReadoutText {
  return {
    date: formatWeightDate(date, today, labels),
    weight: formatWeight(kilograms),
    change: change === null ? null : formatWeightChange(change),
  };
}
