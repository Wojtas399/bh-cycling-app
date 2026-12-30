import {
  type GarminConnection,
  type GarminFeatureSwitch,
  garminRow,
} from '../garminConnection';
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

const SWITCH_ON: GarminFeatureSwitch = { loading: false, enabled: true };
const SWITCH_OFF: GarminFeatureSwitch = { loading: false, enabled: false };
const NOT_CONNECTED: GarminConnection = { status: 'notConnected' };
const INTERVALS_CONNECTED = { loading: false, isConnected: true };
const UPLOAD = {
  kind: 'uploadOriginalFile',
  intervalsUrl: 'https://intervals.icu',
};
const CONNECT_GARMIN = { kind: 'connectGarmin' };

function garminOffer(
  garmin: GarminConnection = NOT_CONNECTED,
  featureSwitch: GarminFeatureSwitch = SWITCH_ON,
) {
  return garminRow(garmin, INTERVALS_CONNECTED, featureSwitch);
}

describe('withheldActivityHelp', () => {
  it('offers a Strava Activity its Strava page first, by its intervals.icu id, then the upload to Intervals.icu', () => {
    expect(
      withheldActivityHelp({ id: '12345', source: 'strava' }, garminOffer()),
    ).toEqual([
      { kind: 'viewOnStrava', url: 'https://www.strava.com/activities/12345' },
      UPLOAD,
    ]);
  });

  it('offers an Activity from another Source only the upload to Intervals.icu, with no Strava link or Garmin', () => {
    expect(
      withheldActivityHelp({ id: '12345', source: 'other' }, garminOffer()),
    ).toEqual([UPLOAD]);
  });

  it('offers a Garmin Connect Activity the upload, then connecting Garmin, while the switch is on', () => {
    expect(
      withheldActivityHelp(
        { id: '12345', source: 'garminConnect' },
        garminOffer(NOT_CONNECTED, SWITCH_ON),
      ),
    ).toEqual([UPLOAD, CONNECT_GARMIN]);
  });

  it('offers a Garmin Connect Activity only the upload while the switch is off', () => {
    expect(
      withheldActivityHelp(
        { id: '12345', source: 'garminConnect' },
        garminOffer(NOT_CONNECTED, SWITCH_OFF),
      ),
    ).toEqual([UPLOAD]);
  });

  it('offers connecting Garmin again after the connection was ended in Garmin Connect', () => {
    expect(
      withheldActivityHelp(
        { id: '12345', source: 'garminConnect' },
        garminOffer({ status: 'endedInGarmin' }),
      ),
    ).toEqual([UPLOAD, CONNECT_GARMIN]);
  });

  it('offers no Garmin to an athlete who is already connected', () => {
    expect(
      withheldActivityHelp(
        { id: '12345', source: 'garminConnect' },
        garminOffer({
          status: 'connected',
          connectedOn: '2026-12-26',
          partialPermissions: false,
        }),
      ),
    ).toEqual([UPLOAD]);
  });

  it('offers no Garmin until the Garmin Connection has loaded', () => {
    expect(
      withheldActivityHelp(
        { id: '12345', source: 'garminConnect' },
        garminOffer({ status: 'loading' }),
      ),
    ).toEqual([UPLOAD]);
  });
});
