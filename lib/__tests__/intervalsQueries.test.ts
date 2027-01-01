import { buildActivityDetails } from '../activityDetails';
import {
  activityDetailsQueryOptions,
  athleteSettingsQueryOptions,
  fitnessQueryOptions,
  monthQueryOptions,
  nextRaceQueryOptions,
  noteDetailsQueryOptions,
  raceQueryOptions,
  routeQueryOptions,
  selectMonth,
  selectTodayEntry,
  selectWorkoutDetails,
  todayQueryOptions,
  upcomingQueryOptions,
  usesGarminQueryOptions,
  weightQueryOptions,
  wellnessDetailsQueryOptions,
  workoutDayQueryOptions,
  workoutDetailsQueryOptions,
} from '../intervalsQueries';
import { getUpcomingItems } from '../upcomingWorkouts';
import { workoutDay } from '../workoutDetails';
import { skipToken } from '@tanstack/react-query';

const TODAY = '2026-02-11';
const OTHER_DAY = '2026-02-12';
const CREDENTIALS = { accessToken: 'token-1', athleteId: 'athlete-1' };
const ACTIVITY = { id: 'i42', day: '2026-02-10' };

describe('query keys', () => {
  it.each([
    ['the athlete settings', athleteSettingsQueryOptions(CREDENTIALS).queryKey],
    [
      'the upcoming items',
      upcomingQueryOptions(CREDENTIALS, TODAY, stored =>
        getUpcomingItems(stored, TODAY, []),
      ).queryKey,
    ],
    ['the next Race', nextRaceQueryOptions(CREDENTIALS, TODAY).queryKey],
    [
      "today's Wellness Entry",
      todayQueryOptions(CREDENTIALS, TODAY, 'on', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
    ],
    [
      "today's Fitness alone",
      todayQueryOptions(CREDENTIALS, TODAY, 'off', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
    ],
    ['the Fitness year', fitnessQueryOptions(CREDENTIALS, TODAY).queryKey],
    [
      'whether the athlete uses Garmin',
      usesGarminQueryOptions(CREDENTIALS, TODAY).queryKey,
    ],
    [
      'a month',
      monthQueryOptions(CREDENTIALS, '2026-02', stored =>
        selectMonth(stored, TODAY, []),
      ).queryKey,
    ],
    [
      "a Workout's details",
      workoutDetailsQueryOptions(CREDENTIALS, 42, true, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
    ],
    ['a Note', noteDetailsQueryOptions(CREDENTIALS, 42).queryKey],
    [
      "an Activity's details",
      activityDetailsQueryOptions(
        CREDENTIALS,
        ACTIVITY,
        true,
        buildActivityDetails,
      ).queryKey,
    ],
    ['a paired Race', raceQueryOptions(CREDENTIALS, 42).queryKey],
    ['a Route', routeQueryOptions(CREDENTIALS, 'i42').queryKey],
  ])(
    "keys %s under the athlete's prefix, never by the access token",
    (_, queryKey) => {
      expect(queryKey.slice(0, 2)).toEqual(['intervals', 'athlete-1']);
      expect(JSON.stringify(queryKey)).not.toContain(CREDENTIALS.accessToken);
    },
  );

  it.each([
    [
      'the upcoming items of another day',
      upcomingQueryOptions(CREDENTIALS, TODAY, stored =>
        getUpcomingItems(stored, TODAY, []),
      ).queryKey,
      upcomingQueryOptions(CREDENTIALS, OTHER_DAY, stored =>
        getUpcomingItems(stored, OTHER_DAY, []),
      ).queryKey,
    ],
    [
      'the next Race seen from another day',
      nextRaceQueryOptions(CREDENTIALS, TODAY).queryKey,
      nextRaceQueryOptions(CREDENTIALS, OTHER_DAY).queryKey,
    ],
    [
      "another day's Wellness Entry",
      todayQueryOptions(CREDENTIALS, TODAY, 'on', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
      todayQueryOptions(CREDENTIALS, OTHER_DAY, 'on', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
    ],
    [
      "today's Fitness read alone, without Wellness",
      todayQueryOptions(CREDENTIALS, TODAY, 'on', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
      todayQueryOptions(CREDENTIALS, TODAY, 'off', stored =>
        selectTodayEntry(stored, []),
      ).queryKey,
    ],
    [
      'the Fitness year up to another day',
      fitnessQueryOptions(CREDENTIALS, TODAY).queryKey,
      fitnessQueryOptions(CREDENTIALS, OTHER_DAY).queryKey,
    ],
    [
      'the Weight read up to another day',
      weightQueryOptions(CREDENTIALS, TODAY, true).queryKey,
      weightQueryOptions(CREDENTIALS, OTHER_DAY, true).queryKey,
    ],
    [
      'the Wellness details up to another day',
      wellnessDetailsQueryOptions(CREDENTIALS, TODAY, true).queryKey,
      wellnessDetailsQueryOptions(CREDENTIALS, OTHER_DAY, true).queryKey,
    ],
    [
      'whether the athlete uses Garmin, seen from another day',
      usesGarminQueryOptions(CREDENTIALS, TODAY).queryKey,
      usesGarminQueryOptions(CREDENTIALS, OTHER_DAY).queryKey,
    ],
    [
      'another month',
      monthQueryOptions(CREDENTIALS, '2026-02', stored =>
        selectMonth(stored, TODAY, []),
      ).queryKey,
      monthQueryOptions(CREDENTIALS, '2026-03', stored =>
        selectMonth(stored, TODAY, []),
      ).queryKey,
    ],
    [
      "another Workout's details",
      workoutDetailsQueryOptions(CREDENTIALS, 42, true, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
      workoutDetailsQueryOptions(CREDENTIALS, 43, true, stored =>
        selectWorkoutDetails(stored, 43, TODAY, []),
      ).queryKey,
    ],
    [
      "a Workout's details without its Activity's heart rate",
      workoutDetailsQueryOptions(CREDENTIALS, 42, true, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
      workoutDetailsQueryOptions(CREDENTIALS, 42, false, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
    ],
    [
      'another Note',
      noteDetailsQueryOptions(CREDENTIALS, 42).queryKey,
      noteDetailsQueryOptions(CREDENTIALS, 43).queryKey,
    ],
    [
      "another Activity's details",
      activityDetailsQueryOptions(
        CREDENTIALS,
        ACTIVITY,
        true,
        buildActivityDetails,
      ).queryKey,
      activityDetailsQueryOptions(
        CREDENTIALS,
        { ...ACTIVITY, id: 'i43' },
        true,
        buildActivityDetails,
      ).queryKey,
    ],
    [
      "an Activity's details without its heart rate",
      activityDetailsQueryOptions(
        CREDENTIALS,
        ACTIVITY,
        true,
        buildActivityDetails,
      ).queryKey,
      activityDetailsQueryOptions(
        CREDENTIALS,
        ACTIVITY,
        false,
        buildActivityDetails,
      ).queryKey,
    ],
    [
      'another paired Race',
      raceQueryOptions(CREDENTIALS, 42).queryKey,
      raceQueryOptions(CREDENTIALS, 43).queryKey,
    ],
    [
      "another Activity's Route",
      routeQueryOptions(CREDENTIALS, 'i42').queryKey,
      routeQueryOptions(CREDENTIALS, 'i43').queryKey,
    ],
  ])('gives a key of its own to %s', (_, queryKey, otherQueryKey) => {
    expect(queryKey).not.toEqual(otherQueryKey);
  });
});

describe('freshness', () => {
  const FIVE_MINUTES = 5 * 60_000;

  it('keeps the athlete settings fresh for the whole session', () => {
    expect(athleteSettingsQueryOptions(CREDENTIALS).staleTime).toBe(Infinity);
  });

  it.each([
    [
      'the upcoming workouts',
      upcomingQueryOptions(CREDENTIALS, TODAY, stored =>
        getUpcomingItems(stored, TODAY, []),
      ),
    ],
    [
      'a month',
      monthQueryOptions(CREDENTIALS, '2026-02', stored =>
        selectMonth(stored, TODAY, []),
      ),
    ],
    [
      "an Activity's details",
      activityDetailsQueryOptions(
        CREDENTIALS,
        ACTIVITY,
        true,
        buildActivityDetails,
      ),
    ],
    ['the Fitness year', fitnessQueryOptions(CREDENTIALS, TODAY)],
    ['the next Race', nextRaceQueryOptions(CREDENTIALS, TODAY)],
    [
      "today's Wellness Entry",
      todayQueryOptions(CREDENTIALS, TODAY, 'on', stored =>
        selectTodayEntry(stored, []),
      ),
    ],
    [
      "today's Fitness alone",
      todayQueryOptions(CREDENTIALS, TODAY, 'off', stored =>
        selectTodayEntry(stored, []),
      ),
    ],
    [
      "a Workout's details",
      workoutDetailsQueryOptions(CREDENTIALS, 42, true, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ),
    ],
    ['a Note', noteDetailsQueryOptions(CREDENTIALS, 42)],
    ['a paired Race', raceQueryOptions(CREDENTIALS, 42)],
    [
      'whether the athlete uses Garmin',
      usesGarminQueryOptions(CREDENTIALS, TODAY),
    ],
  ])('lets %s go stale after 5 minutes and refetch on focus', (_, options) => {
    expect(options.staleTime).toBe(FIVE_MINUTES);
    expect(options.refetchOnWindowFocus).toBe(true);
  });
});

describe('workoutDayQueryOptions', () => {
  it("shares the Workout details' key, so reading the day fetches nothing more", () => {
    expect(
      workoutDayQueryOptions(CREDENTIALS, 42, true, stored =>
        workoutDay(stored, 42),
      ).queryKey,
    ).toEqual(
      workoutDetailsQueryOptions(CREDENTIALS, 42, true, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
    );
  });
});

describe('routeQueryOptions', () => {
  it('keeps a loaded Route fresh forever', () => {
    expect(routeQueryOptions(CREDENTIALS, 'i42').staleTime).toBe(Infinity);
  });
});

describe('usesGarminQueryOptions', () => {
  it('is skipped without credentials', () => {
    expect(usesGarminQueryOptions(null, TODAY).queryFn).toBe(skipToken);
  });
});

describe('athleteSettingsQueryOptions', () => {
  it('is skipped without credentials', () => {
    expect(athleteSettingsQueryOptions(null).queryFn).toBe(skipToken);
  });
});
