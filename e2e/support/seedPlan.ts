import type { LocalDateString } from '../../lib/localDate';
import type { WellnessSectionKey } from '../../lib/wellnessDetails';

interface SeedEventBase {
  external_id: string;
  name: string;
  date: LocalDateString;
  day: Date;
}

export interface SeedWorkout extends SeedEventBase {
  category: 'WORKOUT';
  type: 'Ride';
  description: string;
}

export interface SeedNote extends SeedEventBase {
  category: 'NOTE';
  description: string;
}

export interface SeedRace extends SeedEventBase {
  category: 'RACE_A';
  type: 'Run';
}

export interface SeedRide {
  external_id: string;
  name: string;
  deviceName: string;
  date: LocalDateString;
  day: Date;
  tcx: string;
}

export interface SeedWeight {
  date: LocalDateString;
  day: Date;
  kilograms: number;
  shown: string;
  inField: string;
}

export interface EnteredWeight {
  typed: string;
  shown: string;
  inField: string;
}

export interface WeightEntryPlan {
  date: LocalDateString;
  added: EnteredWeight;
  changed: EnteredWeight;
}

export interface SeedWellnessValues {
  readiness: number;
  sleepSecs: number;
  sleepScore: number;
  hrv: number;
  restingHR: number;
}

export interface SeedWellnessDay {
  date: LocalDateString;
  values: SeedWellnessValues;
}

type HomeWellnessCardField = keyof SeedWellnessValues | 'hrvSDNN';

export interface ClearedWellnessDay {
  date: LocalDateString;
  values: Record<HomeWellnessCardField, number>;
}

export interface SeedWellness {
  days: SeedWellnessDay[];
  clearedToday: ClearedWellnessDay;
  latestSpoken: Record<WellnessSectionKey, string>;
}

export interface SeedGarminWellnessValues {
  sleepSeconds: number;
  hrvMilliseconds: number;
  restingHeartRateBpm: number;
}

export interface SeedGarmin {
  connectedAt: Date;
  wellness: { date: LocalDateString; values: SeedGarminWellnessValues };
  gapInIntervals: { date: LocalDateString; values: { restingHR: number } };
}

export interface RideEffort {
  seconds: number;
  watts: number;
  heartRate: number;
}

export type SeedPairedRide = Omit<SeedRide, 'deviceName'>;

export interface SeedCompletedWorkout {
  workout: SeedWorkout;
  ride: SeedPairedRide;
}

export interface SeedPlan {
  events: {
    sweetSpot: SeedWorkout;
    endurance: SeedWorkout;
    race: SeedRace;
    note: SeedNote;
  };
  ride: SeedRide;
  completedWorkout: SeedCompletedWorkout;
  weight: SeedWeight;
  weightEntry: WeightEntryPlan;
  wellness: SeedWellness;
  garmin: SeedGarmin;
  deleteWindow: { oldest: LocalDateString; newest: LocalDateString };
  isSeedOwned: (item: { external_id?: string | null }) => boolean;
}

const SEED_PREFIX = 'e2e-';

const SWEET_SPOT_IN_WORKOUT_SYNTAX = [
  'Warmup',
  '- 10m 50-65%',
  '',
  'Aerobic',
  '- 10m Z2 HR',
  '',
  'Sweet spot',
  '- 30m 88-93%',
  '',
  'Cooldown',
  '- 10m 50%',
].join('\n');
const ENDURANCE_IN_WORKOUT_SYNTAX = ['Endurance', '- 90m 60-70%'].join('\n');
const THRESHOLD_IN_WORKOUT_SYNTAX = [
  'Warmup',
  '- 5m 55%',
  '',
  'Threshold',
  '- 10m 95%',
  '',
  'Cooldown',
  '- 5m 55%',
].join('\n');

const RIDE_EFFORTS_THROUGH_SEVERAL_ZONES: RideEffort[] = [
  { seconds: 4 * 60, watts: 120, heartRate: 112 },
  { seconds: 4 * 60, watts: 170, heartRate: 128 },
  { seconds: 3 * 60, watts: 240, heartRate: 146 },
  { seconds: 2 * 60, watts: 320, heartRate: 165 },
  { seconds: 5 * 60, watts: 130, heartRate: 124 },
];

const RIDE_EFFORTS_FOLLOWING_THE_THRESHOLD_STEPS: RideEffort[] = [
  { seconds: 5 * 60, watts: 140, heartRate: 115 },
  { seconds: 10 * 60, watts: 240, heartRate: 150 },
  { seconds: 5 * 60, watts: 140, heartRate: 120 },
];

const INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH = -1;

const EVERY_HOME_WELLNESS_CARD_FIELD_CLEARED: Record<
  HomeWellnessCardField,
  number
> = {
  readiness: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  sleepSecs: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  sleepScore: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  hrv: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  hrvSDNN: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
  restingHR: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH,
};

const LATEST_WELLNESS_NIGHT: SeedWellnessValues = {
  readiness: 74,
  sleepSecs: 27_000,
  sleepScore: 82,
  hrv: 58,
  restingHR: 48,
};

const WELLNESS_NIGHTS_OLDEST_FIRST: SeedWellnessValues[] = [
  { readiness: 62, sleepSecs: 24_000, sleepScore: 70, hrv: 52, restingHR: 51 },
  { readiness: 68, sleepSecs: 26_100, sleepScore: 78, hrv: 55, restingHR: 49 },
  { readiness: 55, sleepSecs: 21_900, sleepScore: 61, hrv: 47, restingHR: 54 },
  { readiness: 71, sleepSecs: 29_400, sleepScore: 88, hrv: 61, restingHR: 47 },
  LATEST_WELLNESS_NIGHT,
];

const GARMIN_NIGHT_BESIDE_THE_LATEST: SeedGarminWellnessValues = {
  sleepSeconds: 25_200,
  hrvMilliseconds: 64,
  restingHeartRateBpm: LATEST_WELLNESS_NIGHT.restingHR,
};

export function planSeed(today: Date): SeedPlan {
  const year = today.getFullYear();
  const month = today.getMonth();
  const startOfToday = new Date(year, month, today.getDate());
  const enduranceDay = new Date(year, month + 1, 15);
  const raceDay = new Date(year, month, today.getDate() + 1);
  const weightDay = new Date(year, month, today.getDate() - 1);
  const yesterday = toLocalDate(new Date(year, month, today.getDate() - 1));
  const rideStartAtLocalNoon = new Date(year, month, today.getDate(), 12);
  const pairedRideStartInTheMorning = new Date(year, month, today.getDate(), 9);

  return {
    events: {
      sweetSpot: {
        category: 'WORKOUT',
        external_id: `${SEED_PREFIX}today`,
        name: 'E2E Sweet Spot',
        date: toLocalDate(startOfToday),
        day: startOfToday,
        type: 'Ride',
        description: SWEET_SPOT_IN_WORKOUT_SYNTAX,
      },
      endurance: {
        category: 'WORKOUT',
        external_id: `${SEED_PREFIX}next-month`,
        name: 'E2E Endurance',
        date: toLocalDate(enduranceDay),
        day: enduranceDay,
        type: 'Ride',
        description: ENDURANCE_IN_WORKOUT_SYNTAX,
      },
      race: {
        category: 'RACE_A',
        external_id: `${SEED_PREFIX}tomorrow-race`,
        name: 'E2E Goal Race',
        date: toLocalDate(raceDay),
        day: raceDay,
        type: 'Run',
      },
      note: {
        category: 'NOTE',
        external_id: `${SEED_PREFIX}today-note`,
        name: 'E2E Briefing',
        date: toLocalDate(startOfToday),
        day: startOfToday,
        description: 'Bring a spare tube and two bottles.',
      },
    },
    ride: {
      external_id: `${SEED_PREFIX}ride`,
      name: 'E2E Ride',
      deviceName: 'Garmin Edge 540',
      date: toLocalDate(startOfToday),
      day: startOfToday,
      tcx: rideTcx(rideStartAtLocalNoon, RIDE_EFFORTS_THROUGH_SEVERAL_ZONES),
    },
    completedWorkout: {
      workout: {
        category: 'WORKOUT',
        external_id: `${SEED_PREFIX}threshold`,
        name: 'E2E Threshold',
        date: toLocalDate(startOfToday),
        day: startOfToday,
        type: 'Ride',
        description: THRESHOLD_IN_WORKOUT_SYNTAX,
      },
      ride: {
        external_id: `${SEED_PREFIX}threshold-ride`,
        name: 'E2E Threshold Ride',
        date: toLocalDate(startOfToday),
        day: startOfToday,
        tcx: rideTcx(
          pairedRideStartInTheMorning,
          RIDE_EFFORTS_FOLLOWING_THE_THRESHOLD_STEPS,
        ),
      },
    },
    weight: {
      date: toLocalDate(weightDay),
      day: weightDay,
      kilograms: 71.3,
      shown: '71,3 kg',
      inField: '71,3',
    },
    weightEntry: {
      date: toLocalDate(startOfToday),
      added: { typed: '72', shown: '72,0 kg', inField: '72,0' },
      changed: { typed: '73', shown: '73,0 kg', inField: '73,0' },
    },
    wellness: {
      days: WELLNESS_NIGHTS_OLDEST_FIRST.map((values, index) => ({
        date: toLocalDate(
          new Date(
            year,
            month,
            today.getDate() - WELLNESS_NIGHTS_OLDEST_FIRST.length + index,
          ),
        ),
        values,
      })),
      clearedToday: {
        date: toLocalDate(startOfToday),
        values: EVERY_HOME_WELLNESS_CARD_FIELD_CLEARED,
      },
      latestSpoken: {
        readiness: 'Gotowość 74, Wczoraj',
        sleep: 'Sen 7 godz. 30 min, Wczoraj',
        sleepScore: 'Ocena snu 82, Wczoraj',
        hrv: 'HRV 58 ms, Wczoraj',
        restingHr: 'Tętno spoczynkowe 48 bpm, Wczoraj',
      },
    },
    garmin: {
      connectedAt: new Date(year, month, today.getDate() - 7),
      wellness: { date: yesterday, values: GARMIN_NIGHT_BESIDE_THE_LATEST },
      gapInIntervals: {
        date: yesterday,
        values: { restingHR: INTERVALS_CLEARS_A_WELLNESS_NUMBER_WITH },
      },
    },
    deleteWindow: {
      oldest: toLocalDate(new Date(year, month - 1, 1)),
      newest: toLocalDate(lastDayOfMonth(year, month + 2)),
    },
    isSeedOwned: item => item.external_id?.startsWith(SEED_PREFIX) ?? false,
  };
}

export function rideTcx(start: Date, efforts: RideEffort[]): string {
  const startTime = start.toISOString();
  const samples = efforts.flatMap(effort =>
    Array.from({ length: effort.seconds }, () => effort),
  );
  const trackpoints = samples.map(({ watts, heartRate }, second) =>
    [
      '<Trackpoint>',
      `<Time>${new Date(start.getTime() + second * 1000).toISOString()}</Time>`,
      `<HeartRateBpm><Value>${heartRate}</Value></HeartRateBpm>`,
      `<Extensions><ns3:TPX><ns3:Watts>${watts}</ns3:Watts></ns3:TPX></Extensions>`,
      '</Trackpoint>',
    ].join(''),
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:ns3="http://www.garmin.com/xmlschemas/ActivityExtension/v2">',
    '<Activities>',
    '<Activity Sport="Biking">',
    `<Id>${startTime}</Id>`,
    `<Lap StartTime="${startTime}">`,
    `<TotalTimeSeconds>${samples.length}</TotalTimeSeconds>`,
    '<DistanceMeters>0</DistanceMeters>',
    '<Calories>0</Calories>',
    '<Intensity>Active</Intensity>',
    '<TriggerMethod>Manual</TriggerMethod>',
    '<Track>',
    ...trackpoints,
    '</Track>',
    '</Lap>',
    '</Activity>',
    '</Activities>',
    '</TrainingCenterDatabase>',
  ].join('\n');
}

function lastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month + 1, 0);
}

export function toLocalDate(date: Date): LocalDateString {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${date.getFullYear()}-${month}-${day}`;
}
