import {
  type ActivityDetails,
  type ActivityOnDay,
  type StoredActivityDetails,
  activityDetailsIntervalFields,
  activityDetailsListFields,
  toStoredActivity,
  toStoredWithheldActivity,
} from './activityDetails';
import {
  type CalendarRange,
  type CalendarReads,
  type StoredCalendarRange,
  TILE_ACTIVITY_FIELDS,
  calendarItemsByDate,
  readCalendarRange,
} from './calendarItems';
import { type CalendarData, type StoredMonth } from './calendarMonth';
import {
  FITNESS_FIELDS,
  type FitnessDay,
  type FitnessValues,
  fitnessHistoryWindow,
  fitnessRangeWindow,
  toFitnessDays,
  toFitnessValues,
} from './fitness';
import { GARMIN_USE_FIELDS, usesGarmin } from './garminAttribution';
import { type GarminActivity, padForGarminMatching } from './garminMatching';
import { type GarminWellnessDay, fillWellnessDay } from './garminWellness';
import {
  EVENT_CATEGORY,
  IntervalsApiError,
  type IntervalsCalendarEvent,
  getActivities,
  getActivityIntervals,
  getActivityMap,
  getAthleteSettings,
  getCalendarEvent,
  getCalendarEvents,
  getWellness,
  getWellnessRange,
  isNotFoundError,
} from './intervalsApi';
import {
  type LocalDateString,
  type YearMonth,
  addDays,
  endOfMonth,
  fromLocalDateString,
  fromYearMonth,
  toLocalDateString,
} from './localDate';
import { type Note, noteWindow, notesOverlapping, toNotes } from './notes';
import type { ZoneConfig } from './powerZones';
import {
  NEXT_RACE_WINDOW_DAYS,
  type Race,
  compareRacesByDate,
  toRace,
  toRaces,
} from './races';
import { type RideSettings, resolveRideSettings } from './rideSettings';
import { type Route, toRoute } from './route';
import {
  type StoredUpcoming,
  type UpcomingItem,
  upcomingRange,
} from './upcomingWorkouts';
import {
  WEIGHT_FIELDS,
  type WeightMeasurement,
  toWeightMeasurements,
  weightReadWindow,
} from './weight';
import { type WellnessRow, toWellnessRows } from './wellness';
import {
  WELLNESS_DETAILS_FIELDS,
  type WellnessDay,
  toWellnessDay,
  toWellnessDays,
} from './wellnessDetails';
import { isSharedActivity } from './withheldActivity';
import {
  type StoredWorkoutDetails,
  type WorkoutDetails,
  buildWorkoutDetails,
  workoutDetailsActivityFields,
} from './workoutDetails';
import {
  type QueryClient,
  type QueryKey,
  partialMatchKey,
  queryOptions,
  skipToken,
} from '@tanstack/react-query';

export interface IntervalsCredentials {
  accessToken: string;
  athleteId: string;
}

export const intervalsKeys = {
  all: ['intervals'] as const,
  athlete: (athleteId: string | undefined) =>
    [...intervalsKeys.all, athleteId] as const,
  athleteSettings: (athleteId: string | undefined) =>
    [...intervalsKeys.athlete(athleteId), 'athleteSettings'] as const,
  upcoming: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.athlete(athleteId), 'upcoming', today] as const,
  nextRace: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.athlete(athleteId), 'nextRace', today] as const,
  wellness: (
    athleteId: string | undefined,
    today: LocalDateString,
    wellness: WellnessSwitch,
  ) =>
    [
      ...intervalsKeys.athlete(athleteId),
      'wellness',
      today,
      { wellness },
    ] as const,
  fitness: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.athlete(athleteId), 'fitness', today] as const,
  weights: (athleteId: string | undefined) =>
    [...intervalsKeys.athlete(athleteId), 'weight'] as const,
  weight: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.weights(athleteId), today] as const,
  wellnessDetails: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.athlete(athleteId), 'wellnessDetails', today] as const,
  usesGarmin: (athleteId: string | undefined, today: LocalDateString) =>
    [...intervalsKeys.athlete(athleteId), 'usesGarmin', today] as const,
  calendar: (athleteId: string | undefined) =>
    [...intervalsKeys.athlete(athleteId), 'calendar'] as const,
  month: (athleteId: string | undefined, yearMonth: YearMonth) =>
    [...intervalsKeys.calendar(athleteId), 'month', yearMonth] as const,
  workout: (
    athleteId: string | undefined,
    eventId: number,
    withHeartRate: boolean,
  ) =>
    [
      ...intervalsKeys.athlete(athleteId),
      'workout',
      eventId,
      { withHeartRate },
    ] as const,
  note: (athleteId: string | undefined, eventId: number) =>
    [...intervalsKeys.athlete(athleteId), 'note', eventId] as const,
  race: (athleteId: string | undefined, eventId: number | null) =>
    [...intervalsKeys.athlete(athleteId), 'race', eventId] as const,
  activity: (
    athleteId: string | undefined,
    activityId: string | null,
    withHeartRate: boolean,
  ) =>
    [
      ...intervalsKeys.athlete(athleteId),
      'activity',
      activityId,
      { withHeartRate },
    ] as const,
  routes: (athleteId: string | undefined) =>
    [...intervalsKeys.athlete(athleteId), 'route'] as const,
  route: (athleteId: string | undefined, activityId: string | null) =>
    [...intervalsKeys.routes(athleteId), activityId] as const,
};

export function isRouteKey(queryKey: QueryKey): boolean {
  const [, athleteId] = queryKey;

  return (
    typeof athleteId === 'string' &&
    partialMatchKey(queryKey, intervalsKeys.routes(athleteId))
  );
}

export async function removeIntervalsQueries(
  client: QueryClient,
): Promise<void> {
  await client.cancelQueries({ queryKey: intervalsKeys.all });
  client.removeQueries({ queryKey: intervalsKeys.all });
}

const QUERY_KINDS_WITH_HEALTH_DATA: ReadonlySet<unknown> = new Set([
  'wellness',
  'fitness',
  'weight',
  'wellnessDetails',
  'activity',
  'workout',
]);

const HEALTH_DATA_QUERIES = {
  queryKey: intervalsKeys.all,
  predicate: ({ queryKey }: { queryKey: QueryKey }) => {
    const [, , kind] = queryKey;

    return QUERY_KINDS_WITH_HEALTH_DATA.has(kind);
  },
};

export async function removeHealthDataQueries(
  client: QueryClient,
): Promise<void> {
  await client.cancelQueries(HEALTH_DATA_QUERIES);
  client.removeQueries(HEALTH_DATA_QUERIES);
}

const CHANGING_DATA_FRESHNESS = {
  staleTime: 5 * 60_000,
  refetchOnWindowFocus: true,
} as const;

export function athleteSettingsQueryOptions(
  credentials: IntervalsCredentials | null,
) {
  return queryOptions({
    queryKey: intervalsKeys.athleteSettings(credentials?.athleteId),
    queryFn: credentials
      ? async ({ signal }): Promise<RideSettings> =>
          resolveRideSettings(
            await getAthleteSettings(credentials.accessToken, { signal }),
          )
      : skipToken,
    staleTime: Infinity,
  });
}

export type UpcomingSelect = (stored: StoredUpcoming) => UpcomingItem[];

export function upcomingQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
  select: UpcomingSelect,
) {
  return queryOptions({
    queryKey: intervalsKeys.upcoming(credentials?.athleteId, today),
    queryFn: credentials
      ? ({ signal, client }): Promise<StoredUpcoming> =>
          readStoredCalendarRange(
            credentials,
            upcomingRange(today),
            signal,
            client,
          )
      : skipToken,
    select,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function nextRaceQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
) {
  return queryOptions({
    queryKey: intervalsKeys.nextRace(credentials?.athleteId, today),
    queryFn: credentials
      ? async ({ signal }): Promise<Race[]> => {
          const events = await getCalendarEvents(
            credentials.accessToken,
            credentials.athleteId,
            {
              oldest: today,
              newest: toLocalDateString(
                addDays(fromLocalDateString(today), NEXT_RACE_WINDOW_DAYS),
              ),
              category: [
                EVENT_CATEGORY.raceA,
                EVENT_CATEGORY.raceB,
                EVENT_CATEGORY.raceC,
              ],
            },
            { signal },
          );

          return toRaces(events).sort(compareRacesByDate);
        }
      : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export interface TodayEntry {
  fitness: FitnessValues | null;
  wellness: WellnessRow[];
}

export interface StoredTodayEntry {
  fitness: FitnessValues | null;
  wellness: WellnessDay | null;
}

export type WellnessSwitch = 'notYetRead' | 'on' | 'off';

export type TodayEntrySelect = (stored: StoredTodayEntry) => TodayEntry;

export function selectTodayEntry(
  { fitness, wellness }: StoredTodayEntry,
  garminWellness: readonly GarminWellnessDay[],
): TodayEntry {
  return {
    fitness,
    wellness: wellness
      ? toWellnessRows(
          fillWellnessDay(
            wellness,
            garminWellness.find(({ date }) => date === wellness.date),
          ),
        )
      : [],
  };
}

export function todayQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
  wellness: WellnessSwitch,
  select: TodayEntrySelect,
) {
  return queryOptions({
    queryKey: intervalsKeys.wellness(credentials?.athleteId, today, wellness),
    queryFn:
      credentials && wellness !== 'notYetRead'
        ? ({ signal }): Promise<StoredTodayEntry> =>
            wellness === 'on'
              ? readTodayEntry(credentials, today, signal)
              : readTodayFitness(credentials, today, signal)
        : skipToken,
    select,
    ...CHANGING_DATA_FRESHNESS,
  });
}

async function readTodayEntry(
  { accessToken, athleteId }: IntervalsCredentials,
  today: LocalDateString,
  signal: AbortSignal,
): Promise<StoredTodayEntry> {
  const entry = await getWellness(accessToken, athleteId, today, { signal });

  return {
    fitness: toFitnessValues(entry),
    wellness: toWellnessDay(today, entry),
  };
}

async function readTodayFitness(
  { accessToken, athleteId }: IntervalsCredentials,
  today: LocalDateString,
  signal: AbortSignal,
): Promise<StoredTodayEntry> {
  const [entry] = await getWellnessRange(
    accessToken,
    athleteId,
    { oldest: today, newest: today, fields: FITNESS_FIELDS },
    { signal },
  );

  return { fitness: entry ? toFitnessValues(entry) : null, wellness: null };
}

export function fitnessQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
) {
  return queryOptions({
    queryKey: intervalsKeys.fitness(credentials?.athleteId, today),
    queryFn: credentials
      ? async ({ signal }): Promise<FitnessDay[]> => {
          const rows = await getWellnessRange(
            credentials.accessToken,
            credentials.athleteId,
            { ...fitnessHistoryWindow(today), fields: FITNESS_FIELDS },
            { signal },
          );

          return toFitnessDays(rows, today);
        }
      : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function weightQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
  weightEnabled: boolean,
) {
  return queryOptions({
    queryKey: intervalsKeys.weight(credentials?.athleteId, today),
    queryFn:
      credentials && weightEnabled
        ? async ({ signal }): Promise<WeightMeasurement[]> =>
            toWeightMeasurements(
              await getWellnessRange(
                credentials.accessToken,
                credentials.athleteId,
                { ...weightReadWindow(today), fields: WEIGHT_FIELDS },
                { signal },
              ),
            )
        : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function wellnessDetailsQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
  wellnessEnabled: boolean,
) {
  return queryOptions({
    queryKey: intervalsKeys.wellnessDetails(credentials?.athleteId, today),
    queryFn:
      credentials && wellnessEnabled
        ? async ({ signal }): Promise<WellnessDay[]> =>
            toWellnessDays(
              await getWellnessRange(
                credentials.accessToken,
                credentials.athleteId,
                {
                  ...fitnessHistoryWindow(today),
                  fields: WELLNESS_DETAILS_FIELDS,
                },
                { signal },
              ),
            )
        : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function usesGarminQueryOptions(
  credentials: IntervalsCredentials | null,
  today: LocalDateString,
) {
  return queryOptions({
    queryKey: intervalsKeys.usesGarmin(credentials?.athleteId, today),
    queryFn: credentials
      ? async ({ signal }): Promise<boolean> =>
          usesGarmin(
            await getActivities(
              credentials.accessToken,
              credentials.athleteId,
              { ...fitnessRangeWindow(today, '1y'), fields: GARMIN_USE_FIELDS },
              { signal },
            ),
          )
      : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export type MonthSelect = (month: StoredMonth) => CalendarData;

export function selectMonth(
  month: StoredMonth,
  today: LocalDateString,
  garminActivities: readonly GarminActivity[],
): CalendarData {
  return {
    itemsByDate: calendarItemsByDate(month, today, garminActivities),
    notes: month.notes,
  };
}

export function monthQueryOptions(
  credentials: IntervalsCredentials | null,
  yearMonth: YearMonth,
  select: MonthSelect,
) {
  return queryOptions({
    queryKey: intervalsKeys.month(credentials?.athleteId, yearMonth),
    queryFn: credentials
      ? async ({ signal, client }): Promise<StoredMonth> => {
          const first = fromYearMonth(yearMonth);
          const range = {
            oldest: toLocalDateString(first),
            newest: toLocalDateString(endOfMonth(first)),
          };
          const stored = await readStoredCalendarRange(
            credentials,
            range,
            signal,
            client,
          );

          return {
            ...stored,
            notes: notesOverlapping(stored.notes, range.oldest, range.newest),
          };
        }
      : skipToken,
    select,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export type WorkoutDetailsSelect = (
  stored: StoredWorkoutDetails,
) => WorkoutDetails;

export type WorkoutDaySelect = (
  stored: StoredWorkoutDetails,
) => LocalDateString | null;

export function selectWorkoutDetails(
  stored: StoredWorkoutDetails,
  eventId: number,
  today: LocalDateString,
  garminActivities: readonly GarminActivity[],
): WorkoutDetails {
  const details = buildWorkoutDetails(stored, eventId, today, garminActivities);

  if (!details) {
    throw new IntervalsApiError(404, 'The event is not a Workout.');
  }

  return details;
}

export function workoutDetailsQueryOptions(
  credentials: IntervalsCredentials | null,
  eventId: number,
  withHeartRate: boolean,
  select: WorkoutDetailsSelect,
) {
  return queryOptions({
    ...storedWorkoutDetailsQuery(credentials, eventId, withHeartRate),
    select,
  });
}

export function workoutDayQueryOptions(
  credentials: IntervalsCredentials | null,
  eventId: number,
  withHeartRate: boolean,
  select: WorkoutDaySelect,
) {
  return queryOptions({
    ...storedWorkoutDetailsQuery(credentials, eventId, withHeartRate),
    select,
  });
}

function storedWorkoutDetailsQuery(
  credentials: IntervalsCredentials | null,
  eventId: number,
  withHeartRate: boolean,
) {
  return queryOptions({
    queryKey: intervalsKeys.workout(
      credentials?.athleteId,
      eventId,
      withHeartRate,
    ),
    queryFn: credentials
      ? async ({ signal, client }): Promise<StoredWorkoutDetails> => {
          const { accessToken, athleteId } = credentials;
          const rideSettingsPromise = fetchRideSettingsOrCoggan(
            client,
            credentials,
          );
          const eventRead = await getCalendarEvent(
            accessToken,
            athleteId,
            eventId,
            { signal },
          );
          const day = eventRead.start_date_local.slice(0, 10);
          const reads = intervalsCalendarReads(credentials, signal);
          const [read, rideSettings] = await Promise.all([
            readCalendarRange(
              {
                ...reads,
                events: async (range, options) =>
                  appendIfUnlisted(
                    await reads.events(range, options),
                    eventRead,
                  ),
              },
              { oldest: day, newest: day },
              {
                activityFields: workoutDetailsActivityFields(withHeartRate),
                eventOptions: {
                  category: EVENT_CATEGORY.workout,
                  resolve: true,
                },
              },
            ),
            rideSettingsPromise,
          ]);

          return { read, rideSettings };
        }
      : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function noteDetailsQueryOptions(
  credentials: IntervalsCredentials | null,
  eventId: number,
) {
  return queryOptions({
    queryKey: intervalsKeys.note(credentials?.athleteId, eventId),
    queryFn: credentials
      ? async ({ signal }): Promise<Note> => {
          const [note] = toNotes([
            await getCalendarEvent(
              credentials.accessToken,
              credentials.athleteId,
              eventId,
              { signal },
            ),
          ]);

          if (!note)
            throw new IntervalsApiError(404, 'The event is not a Note.');

          return note;
        }
      : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export type ActivityDetailsSelect = (
  stored: StoredActivityDetails,
) => ActivityDetails;

export function activityDetailsQueryOptions(
  credentials: IntervalsCredentials | null,
  activity: ActivityOnDay | null,
  withHeartRate: boolean,
  select: ActivityDetailsSelect,
) {
  return queryOptions({
    queryKey: intervalsKeys.activity(
      credentials?.athleteId,
      activity?.id ?? null,
      withHeartRate,
    ),
    queryFn:
      credentials && activity
        ? ({ signal }): Promise<StoredActivityDetails> =>
            readActivityDetails(credentials, activity, withHeartRate, signal)
        : skipToken,
    select,
    ...CHANGING_DATA_FRESHNESS,
  });
}

async function readActivityDetails(
  { accessToken, athleteId }: IntervalsCredentials,
  { id, day }: ActivityOnDay,
  withHeartRate: boolean,
  signal: AbortSignal,
): Promise<StoredActivityDetails> {
  const [listedNearby, intervals] = await Promise.allSettled([
    getActivities(
      accessToken,
      athleteId,
      {
        ...padForGarminMatching({ oldest: day, newest: day }),
        fields: activityDetailsListFields(withHeartRate),
      },
      { signal },
    ),
    getActivityIntervals(
      accessToken,
      id,
      { fields: activityDetailsIntervalFields(withHeartRate) },
      { signal },
    ),
  ]);
  const listedActivities = fulfilledValue(listedNearby);
  const listed = listedActivities.find(activity => activity.id === id);

  if (!listed) {
    throw new IntervalsApiError(404, 'The Activity is not listed on its day.');
  }

  if (!isSharedActivity(listed)) {
    return toStoredWithheldActivity(listed, listedActivities);
  }

  return {
    isWithheldActivity: false,
    activity: toStoredActivity(
      listed,
      fulfilledValue(intervals),
      withHeartRate,
    ),
  };
}

function fulfilledValue<T>(result: PromiseSettledResult<T>): T {
  if (result.status === 'rejected') throw result.reason;

  return result.value;
}

export function raceQueryOptions(
  credentials: IntervalsCredentials | null,
  eventId: number | null,
) {
  return queryOptions({
    queryKey: intervalsKeys.race(credentials?.athleteId, eventId),
    queryFn:
      credentials && eventId !== null
        ? async ({ signal }): Promise<Race | null> =>
            toRace(
              await getCalendarEvent(
                credentials.accessToken,
                credentials.athleteId,
                eventId,
                { signal },
              ),
            ) ?? null
        : skipToken,
    ...CHANGING_DATA_FRESHNESS,
  });
}

export function routeQueryOptions(
  credentials: IntervalsCredentials | null,
  activityId: string | null,
) {
  return queryOptions({
    queryKey: intervalsKeys.route(credentials?.athleteId, activityId),
    queryFn:
      credentials && activityId !== null
        ? async ({ signal }): Promise<Route | null> => {
            try {
              return toRoute(
                await getActivityMap(credentials.accessToken, activityId, {
                  signal,
                }),
              );
            } catch (error) {
              if (isNotFoundError(error)) return null;

              throw error;
            }
          }
        : skipToken,
    staleTime: Infinity,
  });
}

function intervalsCalendarReads(
  { accessToken, athleteId }: IntervalsCredentials,
  signal: AbortSignal,
): CalendarReads {
  return {
    events: (range, options) =>
      getCalendarEvents(
        accessToken,
        athleteId,
        { ...range, ...options },
        { signal },
      ),
    activities: (range, fields) =>
      getActivities(accessToken, athleteId, { ...range, fields }, { signal }),
  };
}

async function readStoredCalendarRange(
  credentials: IntervalsCredentials,
  range: CalendarRange,
  signal: AbortSignal,
  client: QueryClient,
): Promise<StoredCalendarRange & { notes: Note[] }> {
  const [read, zoneConfig, notes] = await Promise.all([
    readCalendarRange(intervalsCalendarReads(credentials, signal), range, {
      activityFields: TILE_ACTIVITY_FIELDS,
    }),
    fetchZoneConfigOrCoggan(client, credentials),
    fetchNotes(credentials, range, signal),
  ]);

  return { read, range, zoneConfig, notes };
}

async function fetchNotes(
  { accessToken, athleteId }: IntervalsCredentials,
  range: CalendarRange,
  signal: AbortSignal,
): Promise<Note[]> {
  return toNotes(
    await getCalendarEvents(
      accessToken,
      athleteId,
      { ...noteWindow(range), category: EVENT_CATEGORY.note },
      { signal },
    ),
  );
}

function appendIfUnlisted(
  listed: IntervalsCalendarEvent[],
  singleRead: IntervalsCalendarEvent,
): IntervalsCalendarEvent[] {
  return listed.some(({ id }) => id === singleRead.id)
    ? listed
    : [...listed, singleRead];
}

function fetchZoneConfigOrCoggan(
  client: QueryClient,
  credentials: IntervalsCredentials,
): Promise<ZoneConfig> {
  return fetchRideSettingsOrCoggan(client, credentials).then(
    ({ zoneConfig }) => zoneConfig,
  );
}

function fetchRideSettingsOrCoggan(
  client: QueryClient,
  credentials: IntervalsCredentials,
): Promise<RideSettings> {
  return client
    .fetchQuery(athleteSettingsQueryOptions(credentials))
    .catch(() => resolveRideSettings(null));
}
