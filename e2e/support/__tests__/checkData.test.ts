import {
  CHECK_DATA_USAGE,
  checkDataBeforeSeedWindow,
  isCheckData,
  planCheckData,
} from '../checkData';
import { planSeed } from '../seedPlan';

const TODAY = new Date(2026, 11, 28, 14, 30);

function plan(args: string) {
  return planCheckData(args.split(' '), TODAY, 'k3x9');
}

describe('planCheckData', () => {
  it('plans an A Race with an e2e-check- external_id, which the seed owns and deletes', () => {
    const result = plan('add race --name Check --date 2026-12-30');

    expect(result).toEqual({
      dryRun: false,
      plan: {
        action: 'create event',
        event: {
          external_id: 'e2e-check-race-k3x9',
          category: 'RACE_A',
          name: 'Check',
          start_date_local: '2026-12-30T00:00:00',
          type: 'Ride',
        },
      },
    });
    expect(
      planSeed(TODAY).isSeedOwned({ external_id: 'e2e-check-race-k3x9' }),
    ).toBe(true);
    expect(isCheckData({ external_id: 'e2e-check-race-k3x9' })).toBe(true);
  });

  it('plans a Workout with a long name, a start time, a sport and workout steps', () => {
    const longName =
      'Check Workout with a name long enough to wrap onto a third line of the tile';
    const result = planCheckData(
      [
        'add',
        'workout',
        '--name',
        longName,
        '--date',
        'tomorrow',
        '--time',
        '06:45',
        '--type',
        'VirtualRide',
        '--description=- 20m 60%\n- 10m 95%',
      ],
      TODAY,
      'k3x9',
    );

    expect(result).toEqual({
      dryRun: false,
      plan: {
        action: 'create event',
        event: {
          external_id: 'e2e-check-workout-k3x9',
          category: 'WORKOUT',
          name: longName,
          start_date_local: '2026-12-29T06:45:00',
          type: 'VirtualRide',
          description: '- 20m 60%\n- 10m 95%',
        },
      },
    });
  });

  it.each([
    ['A', 'RACE_A'],
    ['B', 'RACE_B'],
    ['c', 'RACE_C'],
  ])('plans a Race of priority %s as %s', (priority, category) => {
    const result = plan(
      `add race --name Check --date today --priority ${priority} --type Run`,
    );

    expect(result).toMatchObject({
      plan: { event: { category, type: 'Run' } },
    });
  });

  it('plans a Note with its text, over the days through --until', () => {
    const result = planCheckData(
      [
        'add',
        'note',
        '--name',
        'Camp',
        '--date',
        'today',
        '--until',
        'today+2',
        '--text',
        'Three days in the hills.',
      ],
      TODAY,
      'k3x9',
    );

    expect(result).toEqual({
      dryRun: false,
      plan: {
        action: 'create event',
        event: {
          external_id: 'e2e-check-note-k3x9',
          category: 'NOTE',
          name: 'Camp',
          start_date_local: '2026-12-28T00:00:00',
          end_date_local: '2026-12-31T00:00:00',
          description: 'Three days in the hills.',
        },
      },
    });
  });

  it('plans a Note with text and no name, and a one-day Note without an end', () => {
    const result = planCheckData(
      ['add', 'note', '--name', '', '--date', 'today', '--text', 'Rest'],
      TODAY,
      'k3x9',
    );

    expect(result).toMatchObject({
      plan: { event: { name: '', description: 'Rest' } },
    });
    expect(result).not.toMatchObject({
      plan: { event: { end_date_local: expect.anything() } },
    });
  });

  it.each([
    ['the day before the window', '2026-10-31'],
    ['the day after the window', '2027-03-01'],
  ])(
    'refuses %s, because the next seed would not delete it, and says which days are open',
    (_, date) => {
      expect(plan(`add workout --name Check --date ${date}`)).toEqual({
        refused: `${date} is outside the days the seed cleans, 2026-11-01 to 2027-02-28, so the next seed wouldn't delete it. Pick a day in that window.`,
      });
    },
  );

  it('accepts the first and last day the seed cleans', () => {
    expect(plan('add workout --name Check --date 2026-11-01')).toMatchObject({
      plan: { event: { start_date_local: '2026-11-01T00:00:00' } },
    });
    expect(plan('add workout --name Check --date 2027-02-28')).toMatchObject({
      plan: { event: { start_date_local: '2027-02-28T00:00:00' } },
    });
  });

  it('takes "today" from the clock in the local time zone, as the seed does', () => {
    const justAfterMidnight = new Date(2027, 0, 1, 0, 5);

    expect(
      planCheckData(
        'add race --name Check --date today'.split(' '),
        justAfterMidnight,
        'k3x9',
      ),
    ).toMatchObject({
      plan: { event: { start_date_local: '2027-01-01T00:00:00' } },
    });
  });

  it('refuses a Note whose last day is outside the window or before its first', () => {
    expect(
      plan('add note --name Camp --date 2027-02-27 --until 2027-03-02'),
    ).toEqual({
      refused: expect.stringMatching(
        /^2027-03-02 is outside the days the seed cleans/,
      ),
    });
    expect(plan('add note --name Camp --date today --until yesterday')).toEqual(
      { refused: '--until 2026-12-27 is before --date 2026-12-28.' },
    );
  });

  it.each(['2026-02-30', '28.12.2026', 'next week', 'today+x'])(
    'refuses %s, which is no day, and says how to write one',
    date => {
      expect(
        planCheckData(
          ['add', 'workout', '--name', 'Check', '--date', date],
          TODAY,
          'k3x9',
        ),
      ).toEqual({
        refused: `--date "${date}" isn't a day. Write YYYY-MM-DD, today, yesterday, tomorrow, or today+N or today-N for N days from today.`,
        usage: CHECK_DATA_USAGE,
      });
    },
  );

  it('plans an Activity as a TCX ride with power and heart rate from the chosen start, for the chosen time', () => {
    const result = planCheckData(
      [
        'add',
        'activity',
        '--name',
        'Check Ride',
        '--date',
        'yesterday',
        '--time',
        '17:30',
        '--minutes',
        '45',
        '--watts',
        '210',
        '--heart-rate',
        '150',
        '--device',
        'Garmin Edge 540',
      ],
      TODAY,
      'k3x9',
    );

    expect(result).toMatchObject({
      dryRun: false,
      plan: {
        action: 'upload activity',
        activity: {
          external_id: 'e2e-check-activity-k3x9',
          name: 'Check Ride',
          date: '2026-12-27',
          deviceName: 'Garmin Edge 540',
        },
      },
    });

    const tcx =
      'plan' in result && 'activity' in result.plan
        ? result.plan.activity.tcx
        : '';

    expect(tcx).toContain(
      `<Id>${new Date(2026, 11, 27, 17, 30).toISOString()}</Id>`,
    );
    expect(tcx).toContain('<TotalTimeSeconds>2700</TotalTimeSeconds>');
    expect(tcx).toContain('<ns3:Watts>210</ns3:Watts>');
    expect(tcx).toContain('<HeartRateBpm><Value>150</Value></HeartRateBpm>');
  });

  it('starts an Activity at 07:00 for 30 minutes at 180 W by default, with no device, apart from the seeded rides', () => {
    const result = plan('add activity --name Check --date today');
    const activity =
      'plan' in result && 'activity' in result.plan
        ? result.plan.activity
        : undefined;

    expect(activity?.deviceName).toBeUndefined();
    expect(activity?.tcx).toContain(
      `<Id>${new Date(2026, 11, 28, 7).toISOString()}</Id>`,
    );
    expect(activity?.tcx).toContain(
      '<TotalTimeSeconds>1800</TotalTimeSeconds>',
    );
    expect(activity?.tcx).toContain('<ns3:Watts>180</ns3:Watts>');
  });

  it("sets yesterday's Weight, which the seed writes back to 71.3 kg", () => {
    expect(plan('wellness --date yesterday --weight 120.5')).toEqual({
      dryRun: false,
      plan: {
        action: 'write wellness',
        date: '2026-12-27',
        values: { weight: 120.5 },
      },
    });
  });

  it('clears values with "clear", as Intervals.icu does with -1', () => {
    expect(
      plan('wellness --date today --weight clear --hrv-sdnn clear'),
    ).toMatchObject({
      plan: { date: '2026-12-28', values: { weight: -1, hrvSDNN: -1 } },
    });
  });

  it('sets every Wellness value of a night the seed writes, with sleep in hours', () => {
    expect(
      plan(
        'wellness --date 2026-12-23 --readiness 99 --sleep-hours 9.5 --sleep-score 100 --hrv 120.5 --resting-hr 38',
      ),
    ).toEqual({
      dryRun: false,
      plan: {
        action: 'write wellness',
        date: '2026-12-23',
        values: {
          readiness: 99,
          sleepSecs: 34_200,
          sleepScore: 100,
          hrv: 120.5,
          restingHR: 38,
        },
      },
    });
  });

  it('accepts every field on every day the seed writes or clears it', () => {
    const seed = planSeed(TODAY);
    const nights = seed.wellness.days.map(day => day.date);

    for (const date of [...nights, seed.wellness.clearedToday.date]) {
      expect(
        plan(
          `wellness --date ${date} --readiness 1 --sleep-hours 1 --sleep-score 1 --hrv 1 --resting-hr 1`,
        ),
      ).not.toHaveProperty('refused');
    }

    for (const date of [seed.weight.date, seed.weightEntry.date]) {
      expect(plan(`wellness --date ${date} --weight 1`)).not.toHaveProperty(
        'refused',
      );
    }
  });

  it.each([
    [
      '--weight 80 on a day the seed leaves alone',
      'wellness --date 2026-12-26 --weight 80',
      "The seed doesn't own --weight on 2026-12-26, and check data changes only what the seed owns. It owns --weight on 2026-12-27 and 2026-12-28.",
    ],
    [
      '--hrv-sdnn on a night the seed writes without it',
      'wellness --date yesterday --hrv-sdnn 40',
      "The seed doesn't own --hrv-sdnn on 2026-12-27, and check data changes only what the seed owns. It owns --hrv-sdnn on 2026-12-28.",
    ],
    [
      '--readiness a day before the nights the seed writes',
      'wellness --date today-6 --readiness 50',
      "The seed doesn't own --readiness on 2026-12-22, and check data changes only what the seed owns. It owns --readiness on 2026-12-23, 2026-12-24, 2026-12-25, 2026-12-26, 2026-12-27 and 2026-12-28.",
    ],
  ])('refuses %s, and names the days it may change', (_, args, refused) => {
    expect(plan(args)).toEqual({ refused });
  });

  it.each(['-3', '0', 'abc', '1e3', 'Infinity'])(
    'refuses the value %s, which is neither a positive number nor clear',
    value => {
      expect(
        planCheckData(
          ['wellness', '--date', 'yesterday', `--weight=${value}`],
          TODAY,
          'k3x9',
        ),
      ).toEqual({
        refused: `--weight "${value}" isn't a positive number or clear.`,
        usage: CHECK_DATA_USAGE,
      });
    },
  );

  it('refuses a Wellness change with no value to set', () => {
    expect(plan('wellness --date today')).toEqual({
      refused:
        'Name at least one value to set or clear: --weight, --readiness, --sleep-hours, --sleep-score, --hrv, --resting-hr or --hrv-sdnn.',
      usage: CHECK_DATA_USAGE,
    });
  });

  it("plans removing check data from a year before the seed's window to its end, so a check that crossed a month boundary leaves nothing behind", () => {
    expect(plan('remove')).toEqual({
      dryRun: false,
      plan: {
        action: 'remove',
        window: { oldest: '2025-11-01', newest: '2027-02-28' },
      },
    });
  });

  it('removes what a check added a year ago on the first day it could use', () => {
    const aYearAgo = new Date(2025, 11, 28);
    const added = planCheckData(
      'add workout --name Old --date 2025-11-01'.split(' '),
      aYearAgo,
      'k3x9',
    );
    const removal = plan('remove');

    expect(added).not.toHaveProperty('refused');
    expect(removal).toMatchObject({
      plan: { window: { oldest: '2025-11-01' } },
    });
  });

  it('shows the window and the Weight and Wellness days the seed owns, without changing anything', () => {
    expect(plan('window')).toEqual({
      dryRun: false,
      plan: {
        action: 'show window',
        window: { oldest: '2026-11-01', newest: '2027-02-28' },
        owned: expect.arrayContaining([
          { flag: '--weight', days: ['2026-12-27', '2026-12-28'] },
          { flag: '--hrv-sdnn', days: ['2026-12-28'] },
          {
            flag: '--sleep-hours',
            days: [
              '2026-12-23',
              '2026-12-24',
              '2026-12-25',
              '2026-12-26',
              '2026-12-27',
              '2026-12-28',
            ],
          },
        ]),
      },
    });
  });

  it('marks a dry run, which plans the same change without sending it', () => {
    expect(plan('add race --name Check --date today --dry-run')).toMatchObject({
      dryRun: true,
      plan: { action: 'create event' },
    });
  });

  it('plans help', () => {
    expect(plan('help')).toEqual({ dryRun: false, plan: { action: 'help' } });
    expect(plan('--help')).toEqual({ dryRun: false, plan: { action: 'help' } });
  });

  it.each([
    [
      'no command',
      [],
      'Name a command: add, wellness, remove, window or help.',
    ],
    ['an unknown command', ['delete'], 'Unknown command "delete".'],
    [
      'add without a kind',
      ['add', '--name', 'x'],
      'add needs a kind: workout, race, note or activity.',
    ],
    [
      'an unknown kind',
      ['add', 'ride', '--name', 'x', '--date', 'today'],
      'add takes workout, race, note or activity, not "ride".',
    ],
    [
      'an option the kind does not take',
      ['add', 'workout', '--name', 'x', '--date', 'today', '--priority', 'B'],
      "--priority doesn't apply to add workout, which takes --name, --date, --time, --type and --description.",
    ],
    [
      'an option remove does not take',
      ['remove', '--date', 'today'],
      "--date doesn't apply to remove, which takes no options.",
    ],
    [
      'an unknown option',
      ['add', 'race', '--name', 'x', '--date', 'today', '--colour', 'red'],
      expect.stringContaining("Unknown option '--colour'"),
    ],
    [
      'a missing option value',
      ['add', 'race', '--name'],
      expect.stringContaining("Option '--name <value>' argument missing"),
    ],
    [
      'an extra word',
      ['add', 'race', 'now', '--name', 'x', '--date', 'today'],
      'Unexpected "now".',
    ],
    [
      'a missing name',
      ['add', 'race', '--date', 'today'],
      '--name is required.',
    ],
    [
      'an unknown priority',
      ['add', 'race', '--name', 'x', '--date', 'today', '--priority', 'D'],
      '--priority "D" isn\'t A, B or C.',
    ],
    [
      'a sport with spaces',
      ['add', 'race', '--name', 'x', '--date', 'today', '--type', 'Road race'],
      '--type "Road race" isn\'t an Intervals.icu sport, such as Ride, Run or VirtualRide.',
    ],
    [
      'a time that is not HH:MM',
      ['add', 'race', '--name', 'x', '--date', 'today', '--time', '7:30'],
      '--time "7:30" isn\'t a time. Write HH:MM, such as 07:30.',
    ],
    [
      'Activity minutes out of range',
      ['add', 'activity', '--name', 'x', '--date', 'today', '--minutes', '0'],
      '--minutes "0" isn\'t a whole number from 1 to 360.',
    ],
  ])('refuses %s, with the usage', (_, args, refused) => {
    expect(planCheckData(args, TODAY, 'k3x9')).toEqual({
      refused,
      usage: CHECK_DATA_USAGE,
    });
  });
});

describe('checkDataBeforeSeedWindow', () => {
  it("covers the year before the seed's window, up to the day before it starts, where only check data is deleted", () => {
    expect(checkDataBeforeSeedWindow(TODAY)).toEqual({
      oldest: '2025-11-01',
      newest: '2026-10-31',
    });
    expect(planSeed(TODAY).deleteWindow.oldest).toBe('2026-11-01');
  });
});

describe('isCheckData', () => {
  it("leaves the seed's own items and anything without the prefix to the seed", () => {
    const seed = planSeed(TODAY);
    const seeded = [
      ...Object.values(seed.events),
      seed.ride,
      seed.completedWorkout.workout,
      seed.completedWorkout.ride,
    ];

    expect(seeded.filter(isCheckData)).toEqual([]);
    expect(isCheckData({ external_id: 'e2e-today' })).toBe(false);
    expect(isCheckData({ external_id: 'garmin-123' })).toBe(false);
    expect(isCheckData({ external_id: null })).toBe(false);
    expect(isCheckData({})).toBe(false);
  });
});
