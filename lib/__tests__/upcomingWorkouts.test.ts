import { TILE_ACTIVITY_FIELDS, readCalendarRange } from '../calendarItems';
import type {
  IntervalsActivity,
  IntervalsCalendarEvent,
} from '../intervalsApi';
import type { Note } from '../notes';
import { resolveZoneConfig } from '../powerZones';
import {
  getUpcomingItems,
  upcomingItemKey,
  upcomingRange,
} from '../upcomingWorkouts';
import {
  fakeCalendarReads,
  intervalsActivity,
  intervalsEvent,
} from '@/test-utils/calendarItems';

function event(
  overrides: Partial<IntervalsCalendarEvent>,
): IntervalsCalendarEvent {
  return intervalsEvent({
    start_date_local: '2026-07-25T08:00:00',
    ...overrides,
  });
}

function activity(overrides: Partial<IntervalsActivity>): IntervalsActivity {
  return intervalsActivity({
    start_date_local: '2026-07-25T07:00:00',
    ...overrides,
  });
}

function note(overrides: Partial<Note>): Note {
  return {
    id: 1,
    name: 'Wolne',
    description: null,
    color: null,
    start: '2026-07-25',
    end: '2026-07-26',
    ...overrides,
  };
}

const TODAY = '2026-07-25';
const ZONE_CONFIG = resolveZoneConfig();

async function upcomingItems(
  events: IntervalsCalendarEvent[],
  activities: IntervalsActivity[],
  notes: Note[] = [],
) {
  const range = upcomingRange(TODAY);
  const read = await readCalendarRange(
    fakeCalendarReads({ events, activities }),
    range,
    { activityFields: TILE_ACTIVITY_FIELDS },
  );

  return getUpcomingItems(
    { read, range, zoneConfig: ZONE_CONFIG, notes },
    TODAY,
    [],
  );
}

async function keysAndLabels(
  events: IntervalsCalendarEvent[],
  activities: IntervalsActivity[],
  notes: Note[] = [],
) {
  return (await upcomingItems(events, activities, notes)).map(item => [
    upcomingItemKey(item),
    item.dayLabel,
  ]);
}

describe('getUpcomingItems', () => {
  it("lists today's and tomorrow's Workouts in order, labelled by day", async () => {
    expect(
      await keysAndLabels(
        [
          event({ id: 1, start_date_local: '2026-07-26T07:00:00' }),
          event({ id: 2, start_date_local: '2026-07-25T18:00:00' }),
          event({ id: 3, start_date_local: '2026-07-25T06:00:00' }),
          event({ id: 4, start_date_local: '2026-07-24T08:00:00' }),
          event({ id: 5, start_date_local: '2026-07-27T08:00:00' }),
        ],
        [],
      ),
    ).toEqual([
      ['workout-3', 'today'],
      ['workout-2', 'today'],
      ['workout-1', 'tomorrow'],
    ]);
  });

  it("lists today's Unplanned Activities among today's Workouts", async () => {
    expect(
      await keysAndLabels(
        [event({ id: 1, start_date_local: '2026-07-25T08:00:00' })],
        [
          activity({ id: 'zwift', start_date_local: '2026-07-25T07:00:00' }),
          activity({
            id: 'yesterday',
            start_date_local: '2026-07-24T07:00:00',
          }),
        ],
      ),
    ).toEqual([
      ['activity-zwift', 'today'],
      ['workout-1', 'today'],
    ]);
  });

  it('holds only Workouts tomorrow', async () => {
    expect(
      await keysAndLabels(
        [],
        [activity({ id: 'odd', start_date_local: '2026-07-26T07:00:00' })],
      ),
    ).toEqual([]);
  });

  describe('Races', () => {
    it("lists today's and tomorrow's Races first on their day, in Race order, before Workouts, Activities and Notes", async () => {
      expect(
        await keysAndLabels(
          [
            event({ id: 1, start_date_local: '2026-07-25T06:00:00' }),
            event({
              id: 2,
              category: 'RACE_C',
              start_date_local: '2026-07-25T09:00:00',
            }),
            event({
              id: 3,
              category: 'RACE_A',
              start_date_local: '2026-07-25T11:00:00',
            }),
            event({
              id: 4,
              category: 'RACE_B',
              start_date_local: '2026-07-26T00:00:00',
            }),
            event({ id: 5, start_date_local: '2026-07-26T07:00:00' }),
          ],
          [activity({ id: 'zwift', start_date_local: '2026-07-25T05:00:00' })],
          [note({ id: 10, start: '2026-07-25', end: '2026-07-26' })],
        ),
      ).toEqual([
        ['race-3', 'today'],
        ['race-2', 'today'],
        ['activity-zwift', 'today'],
        ['workout-1', 'today'],
        ['note-10', 'today'],
        ['race-4', 'tomorrow'],
        ['workout-5', 'tomorrow'],
      ]);
    });
  });

  describe('Notes', () => {
    it("lists today's and tomorrow's Notes after each day's items", async () => {
      expect(
        await keysAndLabels(
          [
            event({ id: 1, start_date_local: '2026-07-25T08:00:00' }),
            event({ id: 2, start_date_local: '2026-07-26T08:00:00' }),
          ],
          [activity({ id: 'zwift', start_date_local: '2026-07-25T07:00:00' })],
          [
            note({ id: 10, start: '2026-07-25', end: '2026-07-26' }),
            note({ id: 11, start: '2026-07-26', end: '2026-07-27' }),
          ],
        ),
      ).toEqual([
        ['activity-zwift', 'today'],
        ['workout-1', 'today'],
        ['note-10', 'today'],
        ['workout-2', 'tomorrow'],
        ['note-11', 'tomorrow'],
      ]);
    });

    it('shows a Note that started earlier and still covers today under today', async () => {
      expect(
        await keysAndLabels(
          [],
          [],
          [note({ id: 5, start: '2026-07-20', end: '2026-07-26' })],
        ),
      ).toEqual([['note-5', 'today']]);
    });

    it('shows a Note covering today and tomorrow once, under today', async () => {
      expect(
        await keysAndLabels(
          [],
          [],
          [note({ id: 5, start: '2026-07-25', end: '2026-07-28' })],
        ),
      ).toEqual([['note-5', 'today']]);
    });

    it('leaves out a Note that ended yesterday or starts later', async () => {
      expect(
        await keysAndLabels(
          [],
          [],
          [
            note({ id: 1, start: '2026-07-24', end: '2026-07-25' }),
            note({ id: 2, start: '2026-07-27', end: '2026-07-28' }),
          ],
        ),
      ).toEqual([]);
    });
  });
});
