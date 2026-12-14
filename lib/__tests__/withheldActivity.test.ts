import type { IntervalsActivity } from '../intervalsApi';
import {
  isSharedActivity,
  isWithheldActivity,
  sourceKind,
  toWithheldActivity,
  withheldActivityHelp,
  withheldActivityText,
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

describe('sourceKind', () => {
  it.each([
    ['STRAVA', 'strava'],
    ['GARMIN_CONNECT', 'garminConnect'],
    ['ZWIFT', 'other'],
    ['UPLOAD', 'other'],
    ['', 'other'],
    [undefined, 'other'],
  ] as const)('reads the Source %p as the %p kind', (source, kind) => {
    expect(sourceKind(source)).toBe(kind);
  });
});

describe('toWithheldActivity', () => {
  it('keeps the id, the Source and the local start time of a stub', () => {
    expect(toWithheldActivity(stub('GARMIN_CONNECT'))).toEqual({
      isWithheldActivity: true,
      id: '12847086233',
      source: 'garminConnect',
      startTime: '18:53',
    });
  });
});

describe('withheldActivityText', () => {
  const words = {
    title: (source: string) => `${source} Activity`,
    noData: 'no data shared',
  };

  it('titles a Withheld Activity by its Source, and states its start time and that no data is shared', () => {
    expect(
      withheldActivityText(
        { source: 'garminConnect', startTime: '7:05' },
        words,
      ),
    ).toEqual({
      title: 'garminConnect Activity',
      facts: '7:05 · no data shared',
    });
  });
});

describe('withheldActivityHelp', () => {
  it('offers a Strava Activity its Strava page first, by its intervals.icu id, then the upload to Intervals.icu', () => {
    expect(withheldActivityHelp({ id: '12345', source: 'strava' })).toEqual([
      { kind: 'viewOnStrava', url: 'https://www.strava.com/activities/12345' },
      { kind: 'uploadOriginalFile', intervalsUrl: 'https://intervals.icu' },
    ]);
  });

  it.each([['garminConnect'], ['other']] as const)(
    'offers a %p Activity only the upload to Intervals.icu, with no Strava link',
    source => {
      expect(withheldActivityHelp({ id: '12345', source })).toEqual([
        { kind: 'uploadOriginalFile', intervalsUrl: 'https://intervals.icu' },
      ]);
    },
  );
});
