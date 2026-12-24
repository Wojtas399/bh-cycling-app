import { garminDevice, usesGarmin } from '../garminAttribution';
import type { IntervalsActivity } from '../intervalsApi';
import { intervalsActivity } from '@/test-utils/calendarItems';
import { readIntervalsBody } from '@/test-utils/intervalsJson';

function withheldStub(fields: Partial<IntervalsActivity>): IntervalsActivity {
  return readIntervalsBody<IntervalsActivity>(
    { id: '12847086233', start_date_local: '2026-12-01T18:53:20', ...fields },
    { _note: 'GARMIN_CONNECT activities are not available via the API' },
  );
}

describe('garminDevice', () => {
  it.each([['Garmin Edge 540'], ['GARMIN FR 965'], ['garmin edge 1040']])(
    'names the Garmin device %p as given',
    deviceName => {
      expect(garminDevice(intervalsActivity({ device_name: deviceName }))).toBe(
        deviceName,
      );
    },
  );

  it('names a Garmin device on an Activity the athlete uploaded as a file', () => {
    expect(
      garminDevice(
        intervalsActivity({ source: 'UPLOAD', device_name: 'Garmin Edge 840' }),
      ),
    ).toBe('Garmin Edge 840');
  });

  it.each([['Wahoo ELEMNT BOLT'], ['Zwift'], ['']])(
    'names no device for the non-Garmin device %p',
    deviceName => {
      expect(
        garminDevice(intervalsActivity({ device_name: deviceName })),
      ).toBeNull();
    },
  );

  it('names no device when the Activity has no device name', () => {
    expect(garminDevice(intervalsActivity({}))).toBeNull();
  });

  it('names no device for a Withheld Activity, whose title names its Source', () => {
    expect(
      garminDevice(
        withheldStub({
          source: 'GARMIN_CONNECT',
          device_name: 'Garmin Edge 540',
        }),
      ),
    ).toBeNull();
  });
});

describe('usesGarmin', () => {
  it('says the athlete uses Garmin when an Activity was recorded on a Garmin device', () => {
    expect(
      usesGarmin([
        { id: 'i1', source: 'UPLOAD', device_name: 'Wahoo ELEMNT BOLT' },
        { id: 'i2', source: 'UPLOAD', device_name: 'Garmin Edge 540' },
      ]),
    ).toBe(true);
  });

  it('says the athlete uses Garmin when Intervals.icu withholds an Activity from Garmin Connect', () => {
    expect(
      usesGarmin([
        { id: 'i1', source: 'STRAVA' },
        { id: 'i2', source: 'GARMIN_CONNECT' },
      ]),
    ).toBe(true);
  });

  it('says the athlete does not use Garmin when no Activity comes from a Garmin', () => {
    expect(
      usesGarmin([
        { id: 'i1', source: 'STRAVA' },
        { id: 'i2', source: 'UPLOAD', device_name: 'Wahoo ELEMNT BOLT' },
        { id: 'i3', source: 'ZWIFT', device_name: 'Zwift' },
        { id: 'i4', source: 'OAUTH_CLIENT' },
      ]),
    ).toBe(false);
  });

  it('says the athlete does not use Garmin without any Activity', () => {
    expect(usesGarmin([])).toBe(false);
  });
});
