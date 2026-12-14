import { type ActivityTileWords, activityTileContent } from '../activityTile';
import {
  unplannedActivity,
  unplannedWithheldActivity,
} from '@/test-utils/calendarItems';

const WORDS: ActivityTileWords = {
  withheldActivity: {
    title: source => `${source} Activity`,
    noData: 'no data shared',
  },
  load: load => `TL ${load}`,
};

describe('activityTileContent', () => {
  it('shows a shared Activity by its name, sport icon, Garmin device and metrics', () => {
    expect(
      activityTileContent(
        unplannedActivity({
          name: 'Dojazd do pracy',
          type: 'Ride',
          durationSeconds: 5400,
          distanceMeters: 30_500,
          load: 26.4,
          garminDevice: 'Garmin Edge 540',
        }),
        WORDS,
      ),
    ).toEqual({
      title: 'Dojazd do pracy',
      icon: 'bicycle',
      garminDevice: 'Garmin Edge 540',
      facts: '1h 30m · 30,5 km · TL 26',
    });
  });

  it('leaves out the device and the metrics line when a shared Activity has neither', () => {
    expect(
      activityTileContent(
        unplannedActivity({ name: 'Spacer', type: 'Walk' }),
        WORDS,
      ),
    ).toEqual({ title: 'Spacer', icon: 'footsteps' });
  });

  it('titles a Withheld Activity by its Source, with the generic sport icon, its start time and that no data is shared', () => {
    expect(
      activityTileContent(
        unplannedWithheldActivity({ source: 'strava', startTime: '7:05' }),
        WORDS,
      ),
    ).toEqual({
      title: 'strava Activity',
      icon: 'fitness',
      facts: '7:05 · no data shared',
    });
  });
});
