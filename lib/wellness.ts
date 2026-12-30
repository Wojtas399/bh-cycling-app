import { formatDuration } from './formatDuration';
import { formatHeartRate } from './formatWorkoutMetric';
import type { WellnessDay } from './wellnessDetails';

export interface WellnessRow {
  key: 'readiness' | 'sleep' | 'sleepScore' | 'hrv' | 'hrvSdnn' | 'restingHr';
  value: string;
}

export function toWellnessRows(day: WellnessDay): WellnessRow[] {
  const metrics: [WellnessRow['key'], number | null, Format][] = [
    ['readiness', day.readiness, whole],
    ['sleep', day.sleepSeconds, formatDuration],
    ['sleepScore', day.sleepScore, whole],
    day.hrvRmssd === null
      ? ['hrvSdnn', day.hrvSdnn, milliseconds]
      : ['hrv', day.hrvRmssd, milliseconds],
    ['restingHr', day.restingHeartRate, formatHeartRate],
  ];

  return metrics.flatMap(([key, value, format]) =>
    value === null ? [] : [{ key, value: format(value) }],
  );
}

type Format = (value: number) => string;

function whole(value: number): string {
  return `${Math.round(value)}`;
}

function milliseconds(value: number): string {
  return `${whole(value)} ms`;
}
