import { withPolishDecimalComma } from './formatWorkoutMetric';
import {
  type LocalDateString,
  addDays,
  fromLocalDateString,
  toLocalDateString,
} from './localDate';

export interface WeightMeasurement {
  date: LocalDateString;
  kilograms: number;
}

const WEIGHT_HISTORY_DAYS = 365;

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

export function formatWeight(kilograms: number): string {
  return `${withPolishDecimalComma(kilograms, 1)} kg`;
}
