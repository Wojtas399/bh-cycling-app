import {
  type WellnessReadoutWords,
  formatWellnessSection,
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
  sectionTitles: {
    readiness: 'Gotowość',
    sleep: 'Sen',
    sleepScore: 'Ocena snu',
    hrv: 'HRV',
    restingHr: 'Tętno spoczynkowe',
  },
  noData: 'Brak danych w tym okresie',
  spokenLatest: ({ section, value, date }) => `${section} ${value}, ${date}`,
  spokenAverage: average => `Średnia z okresu ${average}`,
};

describe('formatWellnessSection', () => {
  it('shows the latest Sleep as a duration with its date, and the range average as a duration', () => {
    expect(
      formatWellnessSection(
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
      title: 'Sen',
      latest: { date: '3 gru', value: '8h' },
      average: '7h 45m',
      accessibilityLabel: 'Sen 8 godz., 3 gru. Średnia z okresu 7 godz. 45 min',
    });
  });

  it('names a night that ends today, and speaks no average without one', () => {
    expect(
      formatWellnessSection(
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
      title: 'Sen',
      latest: { date: 'Dziś', value: '7h 5m' },
      average: null,
      accessibilityLabel: 'Sen 7 godz. 5 min, Dziś',
    });
  });

  it('says a section has no data in range', () => {
    expect(
      formatWellnessSection(
        { key: 'sleep', days: [], latest: null, average: null },
        TODAY,
        WORDS,
      ),
    ).toEqual({
      title: 'Sen',
      latest: null,
      average: null,
      accessibilityLabel: 'Sen. Brak danych w tym okresie',
    });
  });
});
