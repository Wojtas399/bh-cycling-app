import type { ActivityOnDay } from './activityDetails';
import {
  type ActivityHeartRateField,
  type ActivityMetric,
  summariseActivity,
  withHeartRateFields,
} from './activitySummary';
import {
  type ActivityField,
  type CalendarRangeRead,
  findWorkout,
  pairCalendarRange,
} from './calendarItems';
import { activityCompliance } from './compliance';
import { isCyclingWorkout, rideSteps } from './cyclingWorkout';
import { garminDevice } from './garminAttribution';
import { type GarminActivity, matchedGarminActivity } from './garminMatching';
import type { IntervalsActivity, IntervalsCalendarEvent } from './intervalsApi';
import { isFiniteNumber } from './isFiniteNumber';
import type { LocalDateString } from './localDate';
import { plannedDurationSeconds } from './plannedDuration';
import type { ProfileCard } from './profileCard';
import type { RideSettings } from './rideSettings';
import {
  type RouteSummary,
  summariseGarminRoute,
  summariseRoute,
} from './route';
import { shownTitle } from './shownTitle';
import { stripNoteHtml } from './stripNoteHtml';
import { entries, fromEntries } from './typed';
import {
  type WithheldActivity,
  isWithheldActivity,
  toWithheldActivity,
} from './withheldActivity';
import type { WorkoutStep } from './workoutProfile';
import { type WorkoutStatus, workoutStatus } from './workoutStatus';
import { type WorkoutDetailsStep, buildWorkoutSteps } from './workoutSteps';

const WORKOUT_DETAILS_ACTIVITY_FIELDS = [
  'moving_time',
  'distance',
  'elapsed_time',
  'icu_training_load',
  'icu_intensity',
  'icu_average_watts',
  'icu_weighted_avg_watts',
  'icu_variability_index',
  'average_cadence',
  'total_elevation_gain',
  'calories',
  'icu_joules',
  'average_speed',
  'compliance',
  'stream_types',
  'trainer',
  'device_name',
] as const satisfies readonly ActivityField[];

type WorkoutDetailsActivityField =
  | (typeof WORKOUT_DETAILS_ACTIVITY_FIELDS)[number]
  | ActivityHeartRateField;

export function workoutDetailsActivityFields(
  withHeartRate: boolean,
): readonly WorkoutDetailsActivityField[] {
  return withHeartRateFields(WORKOUT_DETAILS_ACTIVITY_FIELDS, withHeartRate);
}

export interface StoredWorkoutDetails {
  read: CalendarRangeRead<WorkoutDetailsActivityField>;
  rideSettings: RideSettings;
}

export type WorkoutDetailsMode = 'planned' | 'completed';

export interface WorkoutPlanMetrics {
  durationSeconds?: number;
  load?: number;
  intensityPct?: number;
  workKj?: number;
  distanceMeters?: number;
}

export interface WorkoutDetails {
  mode: WorkoutDetailsMode;
  status: WorkoutStatus;
  isCyclingWorkout: boolean;
  title: string;
  date: LocalDateString;
  rideSteps: WorkoutStep[];
  rideSettings: RideSettings;
  steps: WorkoutDetailsStep[];
  comparison: WorkoutComparison | null;
  activityMetrics: ActivityMetric[] | null;
  planMetrics: WorkoutPlanMetrics;
  description?: string;
  route: RouteSummary | null;
  garminDevice: string | null;
  withheldActivity: WithheldActivity | null;
  recordedActivity: ActivityOnDay | null;
}

export type ComparisonMetric = 'duration' | 'load' | 'intensity' | 'work';

export interface ComparisonRow {
  metric: ComparisonMetric;
  planned: number;
  actual: number;
  difference: number;
}

export interface WorkoutComparison {
  rows: ComparisonRow[];
  compliance: number | null;
}

export type ComplianceCard = 'profile' | 'comparison';

export interface WorkoutCompliance {
  value: number;
  shownIn: ComplianceCard;
}

export function workoutCompliance(
  details: Pick<WorkoutDetails, 'comparison'>,
  profile: ProfileCard | null,
): WorkoutCompliance | null {
  const value = details.comparison?.compliance ?? null;

  if (value === null) return null;

  return { value, shownIn: profile ? 'profile' : 'comparison' };
}

export interface ComparisonCardContent {
  rows: ComparisonRow[];
  compliance: number | null;
}

export function comparisonCardContent(
  details: Pick<WorkoutDetails, 'comparison'>,
  compliance: WorkoutCompliance | null,
): ComparisonCardContent | null {
  if (details.comparison === null) return null;

  const shownCompliance =
    compliance?.shownIn === 'comparison' ? compliance.value : null;

  if (details.comparison.rows.length === 0 && shownCompliance === null) {
    return null;
  }

  return { rows: details.comparison.rows, compliance: shownCompliance };
}

export function workoutDay(
  { read }: StoredWorkoutDetails,
  eventId: number,
): LocalDateString | null {
  const event = read.events.find(({ id }) => id === eventId);

  return event ? event.start_date_local.slice(0, 10) : null;
}

export function buildWorkoutDetails(
  { read, rideSettings }: StoredWorkoutDetails,
  eventId: number,
  today: LocalDateString,
  garminActivities: readonly GarminActivity[],
): WorkoutDetails | null {
  const paired = pairCalendarRange(read, garminActivities);
  const workout = findWorkout(paired, eventId);

  if (!workout) return null;

  const { event, activity } = workout;
  const { zoneConfig } = rideSettings;
  const date = event.start_date_local.slice(0, 10);
  const steps = rideSteps(event) ?? [];
  const status = workoutStatus(
    { id: event.id, date },
    new Set(paired.completedEventIds),
    today,
  );
  const measured = activity && !isWithheldActivity(activity) ? activity : null;
  const withheld = activity && !measured ? activity : null;

  return {
    mode: status === 'completed' ? 'completed' : 'planned',
    status,
    isCyclingWorkout: isCyclingWorkout(event),
    title: shownTitle(event.name, 'workout'),
    date,
    rideSteps: steps,
    rideSettings,
    steps: buildWorkoutSteps(steps, zoneConfig),
    comparison: measured ? compareWithPlan(event, measured) : null,
    activityMetrics: measured ? summariseActivity(measured) : null,
    planMetrics: buildPlanMetrics(event),
    ...descriptionWithoutStepLines(event),
    route: measured ? routeOfMeasured(measured, read, garminActivities) : null,
    garminDevice: measured ? garminDevice(measured) : null,
    withheldActivity: withheld ? toWithheldActivity(withheld) : null,
    recordedActivity: measured
      ? { id: measured.id, day: measured.start_date_local.slice(0, 10) }
      : null,
  };
}

function routeOfMeasured(
  measured: IntervalsActivity,
  { activities }: StoredWorkoutDetails['read'],
  garminActivities: readonly GarminActivity[],
): RouteSummary | null {
  const garmin = matchedGarminActivity(
    activities,
    garminActivities,
    measured.id,
  );

  return garmin
    ? summariseGarminRoute(measured, garmin)
    : summariseRoute(measured);
}

function toKj(joules: number | undefined): number | undefined {
  return isFiniteNumber(joules) ? joules / 1000 : undefined;
}

function plannedWorkKjFromTheStepParse(
  event: IntervalsCalendarEvent,
): number | undefined {
  return isCyclingWorkout(event) ? toKj(event.joules) : undefined;
}

function compareWithPlan(
  event: IntervalsCalendarEvent,
  activity: IntervalsActivity,
): WorkoutComparison {
  const pairs: [ComparisonMetric, number | undefined, number | undefined][] = [
    ['duration', plannedDurationSeconds(event), activity.moving_time],
    ['load', event.icu_training_load, activity.icu_training_load],
    ['intensity', event.icu_intensity, activity.icu_intensity],
    ['work', plannedWorkKjFromTheStepParse(event), toKj(activity.icu_joules)],
  ];

  const rows = pairs.flatMap(([metric, planned, actual]) =>
    isFiniteNumber(planned) && isFiniteNumber(actual)
      ? [{ metric, planned, actual, difference: actual - planned }]
      : [],
  );

  return {
    rows,
    compliance: activityCompliance(activity),
  };
}

function descriptionWithoutStepLines(event: IntervalsCalendarEvent): {
  description?: string;
} {
  const text = isCyclingWorkout(event)
    ? event.workout_doc?.description
    : event.description;
  const description = text && stripNoteHtml(text).trim();

  return description ? { description } : {};
}

function buildPlanMetrics(event: IntervalsCalendarEvent): WorkoutPlanMetrics {
  const { icu_training_load, icu_intensity, distance, workout_doc } = event;
  const distanceMeters = [distance, workout_doc?.distance].find(
    metres => isFiniteNumber(metres) && metres > 0,
  );

  return withoutAbsentMetrics({
    durationSeconds: plannedDurationSeconds(event),
    load: icu_training_load,
    intensityPct: icu_intensity,
    workKj: plannedWorkKjFromTheStepParse(event),
    distanceMeters,
  });
}

function withoutAbsentMetrics<
  T extends Record<string, number | null | undefined>,
>(metrics: T): { [K in keyof T]?: number } {
  return fromEntries(
    entries(metrics).flatMap(([key, value]) =>
      isFiniteNumber(value) ? [[key, value] as const] : [],
    ),
  );
}
