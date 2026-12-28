import { isCheckData, planCheckData } from '../checkData';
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
      });
    },
  );
});
