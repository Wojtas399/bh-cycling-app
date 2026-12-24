import { type WorkoutTileWords, workoutTileLabel } from '../workoutTile';

const WORDS: WorkoutTileWords = {
  compliance: percent => `zgodność z planem ${percent}`,
  withheldActivity: source => `Aktywność z ${source}`,
};

describe('workoutTileLabel', () => {
  it('reads the Compliance as the caption before its rounded percentage, after the duration', () => {
    expect(
      workoutTileLabel(
        {
          title: 'E2E Threshold',
          dayLabel: 'Dziś',
          durationSeconds: 1200,
          compliance: 95.4,
          completedWithWithheldActivity: null,
        },
        WORDS,
      ),
    ).toBe('E2E Threshold, Dziś, 20m, zgodność z planem 95%');
  });

  it('reads each text in the order the tile shows it', () => {
    expect(
      workoutTileLabel(
        {
          title: 'Endurance',
          dayLabel: 'Jutro',
          garminDevice: 'Edge 840',
          durationSeconds: 5400,
          completedWithWithheldActivity: {
            isWithheldActivity: true,
            id: 'a1',
            source: 'strava',
            startTime: '07:30',
          },
        },
        WORDS,
      ),
    ).toBe('Endurance, Jutro, Edge 840, 1h 30m, Aktywność z strava');
  });

  it('reads only the title of a tile that shows nothing else', () => {
    expect(
      workoutTileLabel(
        { title: 'Easy spin', completedWithWithheldActivity: null },
        WORDS,
      ),
    ).toBe('Easy spin');
  });
});
