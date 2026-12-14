import {
  type WellnessReadoutWords,
  type WellnessSection,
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
          weeks: null,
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
          weeks: null,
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

  it.each<[string, WellnessSection, string, string, string]>([
    [
      'Readiness as a whole score',
      {
        key: 'readiness',
        days: [],
        latest: { date: '2026-12-03', value: 80.4 },
        average: 75.5,
      },
      '80',
      '76',
      'Gotowość 80, 3 gru. Średnia z okresu 76',
    ],
    [
      'Sleep Score as a whole score',
      {
        key: 'sleepScore',
        days: [],
        latest: { date: '2026-12-03', value: 90.6 },
        average: 84.2,
      },
      '91',
      '84',
      'Ocena snu 91, 3 gru. Średnia z okresu 84',
    ],
    [
      'HRV in whole milliseconds, without naming its kind',
      {
        key: 'hrv',
        kind: 'sdnn',
        days: [],
        latest: { date: '2026-12-03', value: 60.2 },
        average: 55.5,
      },
      '60 ms',
      '56 ms',
      'HRV 60 ms, 3 gru. Średnia z okresu 56 ms',
    ],
    [
      'resting heart rate in whole beats per minute',
      {
        key: 'restingHr',
        days: [],
        latest: { date: '2026-12-03', value: 47 },
        average: 47.6,
      },
      '47 bpm',
      '48 bpm',
      'Tętno spoczynkowe 47 bpm, 3 gru. Średnia z okresu 48 bpm',
    ],
  ])(
    'shows %s, for its latest value and its average',
    (_name, section, value, average, accessibilityLabel) => {
      expect(formatWellnessSection(section, TODAY, WORDS)).toEqual({
        title: WORDS.sectionTitles[section.key],
        latest: { date: '3 gru', value },
        average,
        accessibilityLabel,
      });
    },
  );

  const HRV_IN_RANGE: WellnessSection = {
    key: 'hrv',
    kind: 'rmssd',
    days: [
      { date: '2026-12-02', value: 55.4 },
      { date: '2026-12-03', value: 60.2 },
    ],
    latest: { date: '2026-12-03', value: 60.2 },
    average: 57.8,
  };

  it('shows the held day’s value and date in place of the latest, and keeps the range average', () => {
    expect(
      formatWellnessSection(HRV_IN_RANGE, TODAY, WORDS, {
        firstDay: '2026-12-02',
        lastDay: '2026-12-02',
        value: 55.4,
      }),
    ).toMatchObject({
      latest: { date: '2 gru', value: '55 ms' },
      average: '58 ms',
    });
  });

  it('shows — for a held day without a value', () => {
    expect(
      formatWellnessSection(HRV_IN_RANGE, TODAY, WORDS, {
        firstDay: '2026-12-01',
        lastDay: '2026-12-01',
        value: null,
      }).latest,
    ).toEqual({ date: '1 gru', value: '—' });
  });

  it('keeps speaking the latest value while a day is held, since only a look at the chart holds one', () => {
    expect(
      formatWellnessSection(HRV_IN_RANGE, TODAY, WORDS, {
        firstDay: '2026-12-02',
        lastDay: '2026-12-02',
        value: 55.4,
      }).accessibilityLabel,
    ).toBe('HRV 60 ms, 3 gru. Średnia z okresu 58 ms');
  });

  it.each([
    ['within a month', '2026-11-23', '2026-11-29', '23 – 29 lis'],
    ['across two months', '2026-11-30', '2026-12-06', '30 lis – 6 gru'],
    ['in an earlier year', '2025-12-08', '2025-12-14', '8 – 14 gru 2025'],
    ['across two years', '2025-12-29', '2026-01-04', '29 gru 2025 – 4 sty'],
    ['cut to today', TODAY, TODAY, 'Dziś'],
  ])(
    'names a held Sleep week %s by its first and last day',
    (_name, firstDay, lastDay, date) => {
      expect(
        formatWellnessSection(
          {
            key: 'sleep',
            weeks: [{ firstDay, lastDay, average: 27_000 }],
            days: [{ date: firstDay, value: 27_000 }],
            latest: { date: firstDay, value: 27_000 },
            average: null,
          },
          TODAY,
          WORDS,
          { firstDay, lastDay, value: 27_000 },
        ).latest,
      ).toEqual({ date, value: '7h 30m' });
    },
  );

  it('keeps saying a section has no data in range while a day is held', () => {
    expect(
      formatWellnessSection(
        { key: 'readiness', days: [], latest: null, average: null },
        TODAY,
        WORDS,
        { firstDay: '2026-12-02', lastDay: '2026-12-02', value: null },
      ),
    ).toEqual({
      title: 'Gotowość',
      latest: null,
      average: null,
      accessibilityLabel: 'Gotowość. Brak danych w tym okresie',
    });
  });

  it('says a section has no data in range', () => {
    expect(
      formatWellnessSection(
        { key: 'sleep', weeks: null, days: [], latest: null, average: null },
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
