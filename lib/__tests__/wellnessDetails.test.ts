import {
  type WellnessReadoutWords,
  formatWellnessReadout,
} from '../wellnessDetails';

const TODAY = '2026-12-07';

const WORDS: WellnessReadoutWords = {
  dates: {
    today: 'Dziś',
    yesterday: 'Wczoraj',
    monthsShort: [
      'sty',
      'lut',
      'mar',
      'kwi',
      'maj',
      'cze',
      'lip',
      'sie',
      'wrz',
      'paź',
      'lis',
      'gru',
    ],
  },
  spokenDuration: {
    hours: hours => `${hours} godz.`,
    minutes: minutes => `${minutes} min`,
  },
};

describe('formatWellnessReadout', () => {
  it('shows the latest Sleep as a duration with its date, and the range average as a duration', () => {
    expect(
      formatWellnessReadout(
        {
          key: 'sleep',
          days: [
            { date: '2026-12-02', value: 27_000 },
            { date: '2026-12-03', value: 28_800 },
          ],
          latest: { date: '2026-12-03', value: 28_800 },
          average: 27_900,
        },
        TODAY,
        WORDS,
      ),
    ).toEqual({
      date: '3 gru',
      value: '8h',
      average: '7h 45m',
      spoken: { value: '8 godz.', average: '7 godz. 45 min' },
    });
  });

  it('names a night that ends today', () => {
    expect(
      formatWellnessReadout(
        {
          key: 'sleep',
          days: [{ date: TODAY, value: 25_500 }],
          latest: { date: TODAY, value: 25_500 },
          average: null,
        },
        TODAY,
        WORDS,
      ),
    ).toEqual({
      date: 'Dziś',
      value: '7h 5m',
      average: null,
      spoken: { value: '7 godz. 5 min', average: null },
    });
  });

  it('has nothing to show for a section without a value in range', () => {
    expect(
      formatWellnessReadout(
        { key: 'sleep', days: [], latest: null, average: null },
        TODAY,
        WORDS,
      ),
    ).toBeNull();
  });
});
