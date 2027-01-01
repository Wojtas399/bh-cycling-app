import { buildActivityDetails } from '../activityDetails';
import {
  activityDetailsQueryOptions,
  athleteSettingsQueryOptions,
  fitnessQueryOptions,
  intervalsKeys,
  isRouteKey,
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
import { type QueryKey, skipToken } from '@tanstack/react-query';

const TODAY = '2026-02-11';
const OTHER_DAY = '2026-02-12';
const CREDENTIALS = { accessToken: 'token-1', athleteId: 'athlete-1' };
const ACTIVITY = { id: 'i42', day: '2026-02-10' };

describe('intervalsKeys', () => {
  it('nests every key under the intervals prefix and the athlete', () => {
    expect(intervalsKeys.all).toEqual(['intervals']);
    expect(intervalsKeys.athlete('athlete-1')).toEqual([
      'intervals',
      'athlete-1',
    ]);
    expect(intervalsKeys.athleteSettings('athlete-1')).toEqual([
      'intervals',
      'athlete-1',
      'athleteSettings',
    ]);
    expect(intervalsKeys.upcoming('athlete-1', '2026-10-11')).toEqual([
      'intervals',
      'athlete-1',
      'upcoming',
      '2026-10-11',
    ]);
    expect(intervalsKeys.calendar('athlete-1')).toEqual([
      'intervals',
      'athlete-1',
      'calendar',
    ]);
    expect(intervalsKeys.month('athlete-1', '2026-06')).toEqual([
      'intervals',
      'athlete-1',
      'calendar',
      'month',
      '2026-06',
    ]);
    expect(intervalsKeys.route('athlete-1', 'i42')).toEqual([
      'intervals',
      'athlete-1',
      'route',
      'i42',
    ]);
    expect(intervalsKeys.activity('athlete-1', 'i42', true)).toEqual([
      'intervals',
      'athlete-1',
      'activity',
      'i42',
      { withHeartRate: true },
    ]);
  });
});

describe('isRouteKey', () => {
  it.each<[string, QueryKey]>([
    ['a Route', intervalsKeys.route('athlete-1', 'i42')],
    ["another athlete's Route", intervalsKeys.route('athlete-2', 'i7')],
  ])('recognises %s', (_, queryKey) => {
    expect(isRouteKey(queryKey)).toBe(true);
  });

  it.each<[string, QueryKey]>([
    [
      'an Activity with the same ID',
      intervalsKeys.activity('athlete-1', 'i42', true),
    ],
    ['a Workout', intervalsKeys.workout('athlete-1', 7, true)],
    ['athlete settings', intervalsKeys.athleteSettings('athlete-1')],
    ['a Calendar month', intervalsKeys.month('athlete-1', '2026-11')],
    ['the athlete prefix', intervalsKeys.athlete('athlete-1')],
    ['a key outside Intervals.icu', ['route', 'athlete-1', 'route', 'i42']],
  ])('does not take %s for a Route', (_, queryKey) => {
    expect(isRouteKey(queryKey)).toBe(false);
  });
});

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

  it('keys a query skipped for want of credentials under no athlete', () => {
    expect(athleteSettingsQueryOptions(null).queryKey).toEqual([
      'intervals',
      undefined,
      'athleteSettings',
    ]);
  });

  it('keys a query skipped for want of an id under a null id', () => {
    expect(
      activityDetailsQueryOptions(CREDENTIALS, null, true, buildActivityDetails)
        .queryKey,
    ).toEqual([
      'intervals',
      'athlete-1',
      'activity',
      null,
      { withHeartRate: true },
    ]);
    expect(raceQueryOptions(CREDENTIALS, null).queryKey).toEqual([
      'intervals',
      'athlete-1',
      'race',
      null,
    ]);
    expect(routeQueryOptions(CREDENTIALS, null).queryKey).toEqual([
      'intervals',
      'athlete-1',
      'route',
      null,
    ]);
  });
});

describe('freshness', () => {
  const FIVE_MINUTES = 5 * 60_000;

  it('keeps the athlete settings fresh for the whole session', () => {
    expect(athleteSettingsQueryOptions(CREDENTIALS).staleTime).toBe(Infinity);
  });

  it('lets the upcoming workouts go stale after 5 minutes and refetch on focus', () => {
    const options = upcomingQueryOptions(CREDENTIALS, '2026-10-11', stored =>
      getUpcomingItems(stored, '2026-10-11', []),
    );

    expect(options.staleTime).toBe(FIVE_MINUTES);
    expect(options.refetchOnWindowFocus).toBe(true);
  });

  it('lets a month go stale after 5 minutes and refetch on focus', () => {
    const options = monthQueryOptions(CREDENTIALS, '2026-06', stored =>
      selectMonth(stored, '2026-06-15', []),
    );

    expect(options.staleTime).toBe(FIVE_MINUTES);
    expect(options.refetchOnWindowFocus).toBe(true);
  });

  it("lets an Activity's details go stale after 5 minutes and refetch on focus", () => {
    const options = activityDetailsQueryOptions(
      CREDENTIALS,
      ACTIVITY,
      true,
      buildActivityDetails,
    );

    expect(options.staleTime).toBe(FIVE_MINUTES);
    expect(options.refetchOnWindowFocus).toBe(true);
  });

  it('lets the Fitness year go stale after 5 minutes and refetch on focus', () => {
    const options = fitnessQueryOptions(CREDENTIALS, '2026-11-06');

    expect(options.staleTime).toBe(FIVE_MINUTES);
    expect(options.refetchOnWindowFocus).toBe(true);
  });

  it.each([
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

describe('todayQueryOptions', () => {
  it("is skipped until the athlete's Wellness choice is known", () => {
    expect(
      todayQueryOptions(CREDENTIALS, TODAY, 'notYetRead', stored =>
        selectTodayEntry(stored, []),
      ).queryFn,
    ).toBe(skipToken);
  });
});

describe('fitnessQueryOptions', () => {
  it('is skipped without credentials', () => {
    expect(fitnessQueryOptions(null, '2026-11-06').queryFn).toBe(skipToken);
  });
});

describe('activityDetailsQueryOptions', () => {
  it('is skipped without credentials', () => {
    expect(
      activityDetailsQueryOptions(null, ACTIVITY, true, buildActivityDetails)
        .queryFn,
    ).toBe(skipToken);
  });

  it('is skipped without an Activity id', () => {
    expect(
      activityDetailsQueryOptions(CREDENTIALS, null, true, buildActivityDetails)
        .queryFn,
    ).toBe(skipToken);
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

describe('workoutDetailsQueryOptions', () => {
  it('keys the Workout by its event id and by whether its Activity holds heart rate', () => {
    expect(
      workoutDetailsQueryOptions(CREDENTIALS, 42, false, stored =>
        selectWorkoutDetails(stored, 42, TODAY, []),
      ).queryKey,
    ).toEqual([
      'intervals',
      'athlete-1',
      'workout',
      42,
      { withHeartRate: false },
    ]);
  });
});

describe('routeQueryOptions', () => {
  it("keys the Route by the Activity id under the athlete's prefix", () => {
    expect(routeQueryOptions(CREDENTIALS, 'i42').queryKey).toEqual([
      'intervals',
      'athlete-1',
      'route',
      'i42',
    ]);
  });

  it('is skipped without an Activity id', () => {
    expect(routeQueryOptions(CREDENTIALS, null).queryFn).toBe(skipToken);
  });

  it('is skipped without credentials', () => {
    expect(routeQueryOptions(null, 'i42').queryFn).toBe(skipToken);
  });

  it('keeps a loaded Route fresh forever', () => {
    expect(routeQueryOptions(CREDENTIALS, 'i42').staleTime).toBe(Infinity);
  });
});

describe('noteDetailsQueryOptions', () => {
  it("keys the Note by its event id under the athlete's prefix", () => {
    expect(noteDetailsQueryOptions(CREDENTIALS, 7).queryKey).toEqual([
      'intervals',
      'athlete-1',
      'note',
      7,
    ]);
  });

  it('is skipped without credentials', () => {
    expect(noteDetailsQueryOptions(null, 7).queryFn).toBe(skipToken);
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
