import type { Bpm, Milliseconds, Seconds } from './intervalsApi';
import type { LocalDateString } from './localDate';
import type { WellnessDay } from './wellnessDetails';

export interface GarminWellnessDay {
  date: LocalDateString;
  sleepSeconds?: Seconds;
  hrvMilliseconds?: Milliseconds;
  restingHeartRateBpm?: Bpm;
}

export function fillWellnessDays(
  days: readonly WellnessDay[],
  garmin: readonly GarminWellnessDay[],
): WellnessDay[] {
  if (garmin.length === 0) return [...days];

  const garminByDate = new Map(garmin.map(day => [day.date, day]));
  const intervalsDates = new Set(days.map(({ date }) => date));
  const onlyInGarmin = garmin
    .filter(({ date }) => !intervalsDates.has(date))
    .map(({ date }) => emptyWellnessDay(date));

  return [...days, ...onlyInGarmin]
    .map(day => fillWellnessDay(day, garminByDate.get(day.date)))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function takesAnyValueFromGarmin(
  days: readonly WellnessDay[],
  garmin: readonly GarminWellnessDay[],
): boolean {
  const daysByDate = new Map(days.map(day => [day.date, day]));

  return garmin.some(garminDay => {
    const day =
      daysByDate.get(garminDay.date) ?? emptyWellnessDay(garminDay.date);
    const filled = fillWellnessDay(day, garminDay);

    return (
      filled.sleepSeconds !== day.sleepSeconds ||
      filled.hrvRmssd !== day.hrvRmssd ||
      filled.restingHeartRate !== day.restingHeartRate
    );
  });
}

function emptyWellnessDay(date: LocalDateString): WellnessDay {
  return {
    date,
    readiness: null,
    sleepSeconds: null,
    sleepScore: null,
    hrvRmssd: null,
    hrvSdnn: null,
    restingHeartRate: null,
  };
}

export function fillWellnessDay(
  day: WellnessDay,
  garmin: GarminWellnessDay | undefined,
): WellnessDay {
  if (!garmin) return day;

  return {
    ...day,
    sleepSeconds: day.sleepSeconds ?? garmin.sleepSeconds ?? null,
    hrvRmssd:
      day.hrvRmssd === null && day.hrvSdnn === null
        ? (garmin.hrvMilliseconds ?? null)
        : day.hrvRmssd,
    restingHeartRate:
      day.restingHeartRate ?? garmin.restingHeartRateBpm ?? null,
  };
}
