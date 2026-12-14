import { garminDevice } from '../garminAttribution';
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
