import { withGarminActivities } from '../garminMatching';
import type { IntervalsActivity } from '../intervalsApi';
import { intervalsActivity } from '@/test-utils/calendarItems';
import {
  garminActivity,
  withheldGarminConnectActivity,
} from '@/test-utils/garminActivities';

function filledIds(activities: IntervalsActivity[]): string[] {
  return activities.flatMap(({ id, name }) =>
    name === 'Kampinos gravel' ? [id] : [],
  );
}

describe('withGarminActivities', () => {
  it("fills a Garmin Connect Withheld Activity that carries the Garmin Activity's id, keeping its own id and start", () => {
    const withheld = withheldGarminConnectActivity('2026-12-26T08:30:00', {
      external_id: '25085818414',
    });

    expect(
      withGarminActivities(
        [withheld],
        [
          garminActivity({
            id: '25085818414',
            startDateLocal: '2026-12-26T08:30:12',
            sport: 'GravelRide',
            name: 'Kampinos gravel',
            deviceName: 'Garmin Edge 540',
            movingTimeSeconds: 5400,
            distanceMeters: 48_200,
          }),
        ],
      ),
    ).toEqual([
      {
        id: 'i90001',
        start_date_local: '2026-12-26T08:30:00',
        source: 'GARMIN_CONNECT',
        external_id: '25085818414',
        name: 'Kampinos gravel',
        type: 'GravelRide',
        device_name: 'Garmin Edge 540',
        moving_time: 5400,
        distance: 48_200,
      },
    ]);
  });

  describe('by start time, when the Withheld Activity carries no Garmin id', () => {
    it('fills the Withheld Activity starting within 2 minutes of the Garmin Activity', () => {
      const [filled] = withGarminActivities(
        [withheldGarminConnectActivity('2026-12-26T08:28:12')],
        [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
      );

      expect(filled).toMatchObject({
        id: 'i90001',
        name: 'Kampinos gravel',
      });
    });

    it('fills a Withheld Activity starting exactly 2 minutes after the Garmin Activity', () => {
      const activities = withGarminActivities(
        [withheldGarminConnectActivity('2026-12-26T08:32:12')],
        [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
      );

      expect(filledIds(activities)).toEqual(['i90001']);
    });

    it.each([
      ['before', '2026-12-26T08:28:11'],
      ['after', '2026-12-26T08:32:13'],
    ])(
      'leaves a Withheld Activity starting a second more than 2 minutes %s the Garmin Activity',
      (_, start) => {
        const withheld = withheldGarminConnectActivity(start);

        expect(
          withGarminActivities(
            [withheld],
            [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
          ),
        ).toEqual([withheld]);
      },
    );

    it('matches across midnight', () => {
      const activities = withGarminActivities(
        [withheldGarminConnectActivity('2026-12-27T00:00:30')],
        [garminActivity({ startDateLocal: '2026-12-26T23:59:40' })],
      );

      expect(filledIds(activities)).toEqual(['i90001']);
    });

    it('fills the nearest of several Withheld Activities in the window', () => {
      const activities = withGarminActivities(
        [
          withheldGarminConnectActivity('2026-12-26T08:29:00', { id: 'i1' }),
          withheldGarminConnectActivity('2026-12-26T08:30:00', { id: 'i2' }),
          withheldGarminConnectActivity('2026-12-26T08:31:00', { id: 'i3' }),
        ],
        [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
      );

      expect(filledIds(activities)).toEqual(['i2']);
    });

    it('fills nothing when two Withheld Activities are equally near', () => {
      const activities = withGarminActivities(
        [
          withheldGarminConnectActivity('2026-12-26T08:29:12', { id: 'i1' }),
          withheldGarminConnectActivity('2026-12-26T08:31:12', { id: 'i2' }),
        ],
        [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
      );

      expect(filledIds(activities)).toEqual([]);
    });

    it('fills a Withheld Activity from the nearer of two Garmin Activities, once', () => {
      const activities = withGarminActivities(
        [withheldGarminConnectActivity('2026-12-26T08:30:00')],
        [
          garminActivity({
            id: '1',
            name: 'Far',
            startDateLocal: '2026-12-26T08:31:30',
          }),
          garminActivity({
            id: '2',
            name: 'Near',
            startDateLocal: '2026-12-26T08:30:10',
          }),
        ],
      );

      expect(activities).toEqual([
        expect.objectContaining({ id: 'i90001', name: 'Near' }),
      ]);
    });

    it('fills nothing when two Garmin Activities are equally near one Withheld Activity', () => {
      const withheld = withheldGarminConnectActivity('2026-12-26T08:30:00');

      expect(
        withGarminActivities(
          [withheld],
          [
            garminActivity({ id: '1', startDateLocal: '2026-12-26T08:29:00' }),
            garminActivity({ id: '2', startDateLocal: '2026-12-26T08:31:00' }),
          ],
        ),
      ).toEqual([withheld]);
    });

    it('never fills by start time a Withheld Activity another Garmin Activity fills by id', () => {
      const activities = withGarminActivities(
        [
          withheldGarminConnectActivity('2026-12-26T08:30:00', {
            external_id: '1',
          }),
        ],
        [
          garminActivity({
            id: '2',
            name: 'Same start',
            startDateLocal: '2026-12-26T08:30:00',
          }),
          garminActivity({
            id: '1',
            name: 'Same id',
            startDateLocal: '2026-12-26T08:31:00',
          }),
        ],
      );

      expect(activities).toEqual([
        expect.objectContaining({ id: 'i90001', name: 'Same id' }),
      ]);
    });
  });

  it('matches a Withheld Activity whose own id is the Garmin id', () => {
    const activities = withGarminActivities(
      [
        withheldGarminConnectActivity('2026-12-25T10:00:00', {
          id: '25085818414',
        }),
      ],
      [
        garminActivity({
          id: '25085818414',
          startDateLocal: '2026-12-26T08:30:12',
        }),
      ],
    );

    expect(filledIds(activities)).toEqual(['25085818414']);
  });

  describe('other Sources', () => {
    it.each([
      ['Strava', 'STRAVA'],
      ['an unknown Source', undefined],
    ])(
      'leaves a Withheld Activity from %s, even with the same start or id',
      (_, source) => {
        const withheld = withheldGarminConnectActivity('2026-12-26T08:30:12', {
          source,
          external_id: '25085818414',
        });

        expect(withGarminActivities([withheld], [garminActivity()])).toEqual([
          withheld,
        ]);
      },
    );

    it('leaves an Activity Intervals.icu shares, even when its Source is Garmin Connect', () => {
      const shared = intervalsActivity({
        start_date_local: '2026-12-26T08:30:12',
        source: 'GARMIN_CONNECT',
        external_id: '25085818414',
      });

      expect(withGarminActivities([shared], [garminActivity()])).toEqual([
        shared,
      ]);
    });
  });

  describe('a Garmin FIT the athlete uploaded to Intervals.icu by hand', () => {
    const upload = intervalsActivity({
      id: 'i777',
      name: 'Kampinos (FIT)',
      type: 'GravelRide',
      start_date_local: '2026-12-26T08:31:40',
      device_name: 'Garmin Edge 540',
    });

    it('hides the Withheld Activity and the Garmin Activity, keeping the upload', () => {
      expect(
        withGarminActivities(
          [withheldGarminConnectActivity('2026-12-26T08:30:00'), upload],
          [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
        ),
      ).toEqual([upload]);
    });

    it('hides a Withheld Activity matched by id as well', () => {
      expect(
        withGarminActivities(
          [
            withheldGarminConnectActivity('2026-12-26T08:30:00', {
              external_id: '25085818414',
            }),
            upload,
          ],
          [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
        ),
      ).toEqual([upload]);
    });

    it('hides nothing when the upload starts more than 2 minutes from the Garmin Activity', () => {
      const laterRide = { ...upload, start_date_local: '2026-12-26T08:32:13' };

      expect(
        filledIds(
          withGarminActivities(
            [withheldGarminConnectActivity('2026-12-26T08:30:00'), laterRide],
            [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
          ),
        ),
      ).toEqual(['i90001']);
    });

    it('hides nothing for an upload recorded on another device', () => {
      const wahooRide = { ...upload, device_name: 'Wahoo ELEMNT BOLT' };

      expect(
        filledIds(
          withGarminActivities(
            [withheldGarminConnectActivity('2026-12-26T08:30:00'), wahooRide],
            [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
          ),
        ),
      ).toEqual(['i90001']);
    });
  });

  it('adds no Activity for a Garmin Activity with nothing to match', () => {
    const ride = intervalsActivity({ start_date_local: '2026-12-26T17:00:00' });

    expect(
      withGarminActivities(
        [ride],
        [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
      ),
    ).toEqual([ride]);
  });

  it('leaves the Activities unchanged without Garmin Activities', () => {
    const activities = [
      withheldGarminConnectActivity('2026-12-26T08:30:00'),
      intervalsActivity(),
    ];

    expect(withGarminActivities(activities, [])).toEqual(activities);
  });

  it("takes every recorded metric the Garmin Activity has, in the Activity's fields", () => {
    const [filled] = withGarminActivities(
      [withheldGarminConnectActivity('2026-12-26T08:30:00')],
      [
        garminActivity({
          startDateLocal: '2026-12-26T08:30:12',
          elapsedTimeSeconds: 6000,
          movingTimeSeconds: 5400,
          distanceMeters: 48_200,
          elevationGainMeters: 310,
          averagePowerWatts: 182,
          averageHeartRateBpm: 141,
          maxHeartRateBpm: 176,
          averageCadenceRpm: 84,
        }),
      ],
    );

    expect(filled).toMatchObject({
      elapsed_time: 6000,
      moving_time: 5400,
      distance: 48_200,
      total_elevation_gain: 310,
      icu_average_watts: 182,
      average_heartrate: 141,
      max_heartrate: 176,
      average_cadence: 84,
    });
  });

  it('leaves out the metrics the Garmin Activity lacks, and its device when it names none', () => {
    const withheld = withheldGarminConnectActivity('2026-12-26T08:30:00');

    expect(
      withGarminActivities(
        [withheld],
        [
          {
            id: '25085818414',
            startDateLocal: '2026-12-26T08:30:12',
            sport: 'Other',
            name: 'Yoga',
          },
        ],
      ),
    ).toEqual([{ ...withheld, name: 'Yoga', type: 'Other' }]);
  });

  it('never fills the values only Intervals.icu computes', () => {
    const [filled] = withGarminActivities(
      [withheldGarminConnectActivity('2026-12-26T08:30:00')],
      [garminActivity({ startDateLocal: '2026-12-26T08:30:12' })],
    );

    expect(filled).not.toHaveProperty('icu_training_load');
    expect(filled).not.toHaveProperty('icu_zone_times');
    expect(filled).not.toHaveProperty('compliance');
    expect(filled).not.toHaveProperty('icu_intensity');
  });
});
