import {
  averageWeight,
  changesStoredWeight,
  formatWeight,
  formatWeightDate,
  formatWeightReadout,
  isEnterableWeight,
  latestWeight,
  measurementOn,
  parseEnteredWeight,
  recentWeightTrend,
  weightEntryPlaceholder,
  weightEntryPrefill,
  weightReadout,
  weightsInRange,
} from '../weight';

const TODAY = '2026-12-07';

const DATE_LABELS = {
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
};

describe('latestWeight', () => {
  it('picks the latest measurement across days without one', () => {
    expect(
      latestWeight(
        [
          { date: '2026-11-20', kilograms: 73.1 },
          { date: '2026-12-03', kilograms: 72.4 },
          { date: '2026-11-27', kilograms: 72.8 },
        ],
        TODAY,
      ),
    ).toEqual({ date: '2026-12-03', kilograms: 72.4 });
  });

  it('counts a measurement from the first day of the last year', () => {
    expect(
      latestWeight([{ date: '2025-12-08', kilograms: 74.6 }], TODAY),
    ).toEqual({ date: '2025-12-08', kilograms: 74.6 });
  });

  it('has nothing to show when the latest measurement is a day more than a year old', () => {
    expect(
      latestWeight([{ date: '2025-12-07', kilograms: 74.6 }], TODAY),
    ).toBeNull();
  });

  it('has nothing to show without measurements', () => {
    expect(latestWeight([], TODAY)).toBeNull();
  });
});

describe('formatWeight', () => {
  it('shows kilograms to one decimal place with a Polish decimal comma', () => {
    expect(formatWeight(72.36)).toBe('72,4 kg');
  });

  it('keeps the decimal place on a whole number of kilograms', () => {
    expect(formatWeight(72)).toBe('72,0 kg');
  });
});

describe('formatWeightDate', () => {
  it('says today for a measurement taken today', () => {
    expect(formatWeightDate('2026-12-07', TODAY, DATE_LABELS)).toBe('Dziś');
  });

  it('says yesterday for a measurement taken the day before, across a month', () => {
    expect(formatWeightDate('2026-11-30', '2026-12-01', DATE_LABELS)).toBe(
      'Wczoraj',
    );
  });

  it('shows the day and short month for an older measurement this year', () => {
    expect(formatWeightDate('2026-12-03', TODAY, DATE_LABELS)).toBe('3 gru');
  });

  it('adds the year for a measurement from last year', () => {
    expect(formatWeightDate('2026-12-20', '2027-01-10', DATE_LABELS)).toBe(
      '20 gru 2026',
    );
  });
});

describe('weightsInRange', () => {
  it('keeps the measurements from the first day of the range to today, in date order', () => {
    expect(
      weightsInRange(
        [
          { date: TODAY, kilograms: 72.4 },
          { date: '2026-10-26', kilograms: 73.6 },
          { date: '2026-10-27', kilograms: 73.5 },
          { date: '2026-11-15', kilograms: 73.0 },
        ],
        '6w',
        TODAY,
      ),
    ).toEqual([
      { date: '2026-10-27', kilograms: 73.5 },
      { date: '2026-11-15', kilograms: 73.0 },
      { date: TODAY, kilograms: 72.4 },
    ]);
  });

  it.each([
    ['3m', '2026-09-07', '2026-09-08'],
    ['1y', '2025-12-07', '2025-12-08'],
  ] as const)(
    'leaves out the day before %s starts',
    (range, dayBefore, firstDay) => {
      expect(
        weightsInRange(
          [
            { date: dayBefore, kilograms: 74.6 },
            { date: firstDay, kilograms: 74.2 },
          ],
          range,
          TODAY,
        ),
      ).toEqual([{ date: firstDay, kilograms: 74.2 }]);
    },
  );
});

describe('averageWeight', () => {
  it('has no average without measurements', () => {
    expect(averageWeight([])).toBeNull();
  });

  it('has no average from a single measurement', () => {
    expect(averageWeight([{ date: '2026-12-03', kilograms: 72.4 }])).toBeNull();
  });

  it('averages every measurement in range, to the tenth it is shown with', () => {
    expect(
      averageWeight([
        { date: '2026-11-20', kilograms: 74.6 },
        { date: '2026-11-27', kilograms: 73.1 },
        { date: '2026-12-03', kilograms: 72.4 },
      ]),
    ).toBe(73.4);
  });
});

describe('weightReadout', () => {
  const SHOWN = [
    { date: '2026-11-20', kilograms: 73.1 },
    { date: '2026-12-03', kilograms: 72.4 },
  ];

  it('reads the measurement under the finger', () => {
    expect(weightReadout(SHOWN, 0)).toEqual({
      date: '2026-11-20',
      kilograms: 73.1,
    });
  });

  it('reads the latest measurement when nothing is touched', () => {
    expect(weightReadout(SHOWN, null)).toEqual({
      date: '2026-12-03',
      kilograms: 72.4,
    });
  });

  it('reads the latest measurement when the touched one left with a shorter range', () => {
    expect(weightReadout(SHOWN, 5)).toEqual({
      date: '2026-12-03',
      kilograms: 72.4,
    });
  });
});

describe('formatWeightReadout', () => {
  it('shows the measurement’s date, its Weight and the range average', () => {
    expect(
      formatWeightReadout(
        { date: '2026-12-03', kilograms: 72.4 },
        73.4,
        TODAY,
        DATE_LABELS,
      ),
    ).toEqual({ date: '3 gru', weight: '72,4 kg', average: '73,4 kg' });
  });

  it('names a measurement from today', () => {
    expect(
      formatWeightReadout(
        { date: TODAY, kilograms: 71.3 },
        71.8,
        TODAY,
        DATE_LABELS,
      ),
    ).toEqual({ date: 'Dziś', weight: '71,3 kg', average: '71,8 kg' });
  });

  it('shows no average when the range has none', () => {
    expect(
      formatWeightReadout(
        { date: TODAY, kilograms: 71.3 },
        null,
        TODAY,
        DATE_LABELS,
      ).average,
    ).toBeNull();
  });
});

describe('recentWeightTrend', () => {
  it('has no trend from fewer than two measurements in the last six weeks', () => {
    expect(
      recentWeightTrend(
        [
          { date: '2026-10-26', kilograms: 74 },
          { date: '2026-12-03', kilograms: 72.4 },
        ],
        TODAY,
      ),
    ).toBeNull();
  });

  it('places the last six weeks by their day in the window, with their average', () => {
    expect(
      recentWeightTrend(
        [
          { date: '2026-12-07', kilograms: 72 },
          { date: '2026-10-26', kilograms: 80 },
          { date: '2026-10-27', kilograms: 73 },
          { date: '2026-11-20', kilograms: 72.5 },
        ],
        TODAY,
      ),
    ).toEqual({
      points: [
        { at: 0, value: 73 },
        { at: 24 / 41, value: 72.5 },
        { at: 1, value: 72 },
      ],
      average: 72.5,
    });
  });

  it('rounds the average to the tenth of a kilogram it is shown with', () => {
    expect(
      recentWeightTrend(
        [
          { date: '2026-12-01', kilograms: 72 },
          { date: '2026-12-02', kilograms: 72.1 },
          { date: '2026-12-03', kilograms: 72.1 },
        ],
        TODAY,
      )?.average,
    ).toBe(72.1);
  });
});

describe('parseEnteredWeight', () => {
  it.each([
    ['72,4', 72.4],
    ['72.4', 72.4],
    ['72', 72],
    [' 72,4 ', 72.4],
    ['105,0', 105],
  ])('reads %p as %p kg', (text, kilograms) => {
    expect(parseEnteredWeight(text)).toBe(kilograms);
  });

  it.each([
    ['72,45'],
    ['72,'],
    [',4'],
    ['72,4,5'],
    ['7 2'],
    ['abc'],
    ['-72'],
    [''],
  ])('reads nothing from %p', text => {
    expect(parseEnteredWeight(text)).toBeNull();
  });
});

describe('isEnterableWeight', () => {
  it.each([[20], [72.4], [300]])('accepts %p kg', kilograms => {
    expect(isEnterableWeight(kilograms)).toBe(true);
  });

  it.each([[19.9], [7.2], [300.1], [724]])(
    'rejects %p kg, a likely typo',
    kilograms => {
      expect(isEnterableWeight(kilograms)).toBe(false);
    },
  );
});

describe('measurementOn', () => {
  const MEASUREMENTS = [
    { date: '2026-12-03', kilograms: 72.4 },
    { date: '2026-12-05', kilograms: 72.1 },
  ];

  it("finds the day's measurement", () => {
    expect(measurementOn(MEASUREMENTS, '2026-12-05')).toEqual({
      date: '2026-12-05',
      kilograms: 72.1,
    });
  });

  it('finds nothing on a day without one', () => {
    expect(measurementOn(MEASUREMENTS, '2026-12-04')).toBeNull();
  });

  it('finds nothing before the measurements have loaded', () => {
    expect(measurementOn(undefined, '2026-12-05')).toBeNull();
  });
});

describe('weightEntryPrefill', () => {
  const MEASUREMENTS = [
    { date: '2026-12-03', kilograms: 72.4 },
    { date: '2026-12-05', kilograms: 72 },
  ];

  it("fills the field with the day's measurement, as the app writes it", () => {
    expect(weightEntryPrefill(MEASUREMENTS, '2026-12-03')).toBe('72,4');
    expect(weightEntryPrefill(MEASUREMENTS, '2026-12-05')).toBe('72,0');
  });

  it('leaves the field empty on a day without one', () => {
    expect(weightEntryPrefill(MEASUREMENTS, '2026-12-04')).toBe('');
    expect(weightEntryPrefill(undefined, '2026-12-03')).toBe('');
  });
});

describe('weightEntryPlaceholder', () => {
  it('suggests the latest Weight', () => {
    expect(
      weightEntryPlaceholder(
        [
          { date: '2026-12-05', kilograms: 72.1 },
          { date: '2026-12-03', kilograms: 72.4 },
        ],
        TODAY,
      ),
    ).toBe('72,1');
  });

  it('suggests nothing without a measurement in the last year', () => {
    expect(
      weightEntryPlaceholder([{ date: '2025-12-01', kilograms: 75 }], TODAY),
    ).toBeNull();
    expect(weightEntryPlaceholder(undefined, TODAY)).toBeNull();
  });
});

describe('changesStoredWeight', () => {
  it('is false for an empty field, which has nothing to save', () => {
    expect(changesStoredWeight('', null)).toBe(false);
    expect(changesStoredWeight('  ', 72.4)).toBe(false);
  });

  it("is false for the day's stored Weight, however it is written", () => {
    expect(changesStoredWeight('72,4', 72.4)).toBe(false);
    expect(changesStoredWeight('72.4', 72.4)).toBe(false);
    expect(changesStoredWeight('72', 72)).toBe(false);
  });

  it('is false for a more precise stored Weight, written as the field shows it', () => {
    expect(changesStoredWeight('72,5', 72.45)).toBe(false);
    expect(changesStoredWeight('72.5', 72.45)).toBe(false);
    expect(changesStoredWeight('72,4', 72.45)).toBe(true);
  });

  it('is true for another Weight, or any Weight on a day without one', () => {
    expect(changesStoredWeight('72,5', 72.4)).toBe(true);
    expect(changesStoredWeight('72,4', null)).toBe(true);
  });

  it('is true for text that reads as no Weight, so saving can say why', () => {
    expect(changesStoredWeight('72,45', 72.4)).toBe(true);
    expect(changesStoredWeight('abc', null)).toBe(true);
  });
});
