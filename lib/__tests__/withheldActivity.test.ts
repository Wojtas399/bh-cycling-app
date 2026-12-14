import type { IntervalsActivity } from '../intervalsApi';
import {
  isSharedActivity,
  isWithheldActivity,
  sourceLabel,
  stravaActivityUrl,
} from '../withheldActivity';
import { readIntervalsBody } from '@/test-utils/intervalsJson';

function activity(overrides: Partial<IntervalsActivity>): IntervalsActivity {
  return {
    id: 'i42',
    name: 'Morning Ride',
    type: 'Ride',
    start_date_local: '2026-11-20T08:00:00',
    moving_time: 3600,
    distance: 30_000,
    ...overrides,
  };
}

function stub(source?: string): IntervalsActivity {
  return readIntervalsBody<IntervalsActivity>(
    {
      id: '12847086233',
      start_date_local: '2024-11-07T18:53:20',
      ...(source !== undefined && { source }),
    },
    {
      icu_athlete_id: 'i1',
      _note: `${source} activities are not available via the API`,
    },
  );
}

describe('isWithheldActivity', () => {
  it('is false for an Activity intervals.icu shares, with a name and a type', () => {
    expect(isWithheldActivity(activity({}))).toBe(false);
    expect(isSharedActivity(activity({}))).toBe(true);
  });

  it('is false for a shared Activity whose Source is Garmin Connect', () => {
    expect(isWithheldActivity(activity({ source: 'GARMIN_CONNECT' }))).toBe(
      false,
    );
  });

  it.each([
    ['a Strava stub', stub('STRAVA')],
    ['a Garmin Connect stub', stub('GARMIN_CONNECT')],
    ['a stub with no source', stub()],
  ])('marks %s as a Withheld Activity', (_, withheld) => {
    expect(isWithheldActivity(withheld)).toBe(true);
    expect(isSharedActivity(withheld)).toBe(false);
  });

  it.each([
    ['no type', { type: undefined }],
    ['no name', { name: undefined }],
  ])('marks an Activity with %s as a Withheld Activity', (_, overrides) => {
    expect(isWithheldActivity(activity(overrides))).toBe(true);
  });

  it('marks an Activity with a null name or type as a Withheld Activity', () => {
    const withheld = JSON.parse(
      '{"id":"i42","name":null,"type":null,"start_date_local":"2026-11-20T08:00:00","moving_time":0,"distance":0}',
    );

    expect(isWithheldActivity(withheld)).toBe(true);
  });
});

describe('sourceLabel', () => {
  it.each([
    ['STRAVA', 'strava'],
    ['GARMIN_CONNECT', 'garminConnect'],
    ['ZWIFT', 'other'],
    ['UPLOAD', 'other'],
    ['', 'other'],
    [undefined, 'other'],
  ] as const)('labels the Source %p as %p', (source, label) => {
    expect(sourceLabel(source)).toBe(label);
  });
});

describe('stravaActivityUrl', () => {
  it('links the Strava page of a Strava Activity by its intervals.icu id', () => {
    expect(stravaActivityUrl({ id: '12345', source: 'STRAVA' })).toBe(
      'https://www.strava.com/activities/12345',
    );
  });

  it.each([['GARMIN_CONNECT'], ['ZWIFT'], [undefined]])(
    'builds no Strava link for the Source %p',
    source => {
      expect(stravaActivityUrl({ id: '12345', source })).toBeNull();
    },
  );
});
