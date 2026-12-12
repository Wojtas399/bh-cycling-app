import {
  formatWeight,
  formatWeightChange,
  formatWeightDate,
  formatWeightReadout,
  latestWeight,
  recentWeightTrend,
  weightChangeInRange,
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

describe('weightChangeInRange', () => {
  it('has no change without measurements', () => {
    expect(weightChangeInRange([])).toBeNull();
  });

  it('has no change from a single measurement', () => {
    expect(
      weightChangeInRange([{ date: '2026-12-03', kilograms: 72.4 }]),
    ).toBeNull();
  });

  it('goes from the first measurement to the last, whatever lies between', () => {
    expect(
      weightChangeInRange([
        { date: '2026-11-20', kilograms: 73.1 },
        { date: '2026-11-27', kilograms: 75.0 },
        { date: '2026-12-03', kilograms: 72.4 },
      ]),
    ).toBe(-0.7);
  });

  it('matches the Weights as shown to one decimal place', () => {
    expect(
      weightChangeInRange([
        { date: '2026-11-20', kilograms: 72.36 },
        { date: '2026-12-03', kilograms: 72.44 },
      ]),
    ).toBe(0);
  });
});

describe('formatWeightChange', () => {
  it('signs a gain', () => {
    expect(formatWeightChange(0.8)).toBe('+0,8 kg');
  });

  it('signs a loss', () => {
    expect(formatWeightChange(-1.2)).toBe('-1,2 kg');
  });

  it('leaves no change unsigned', () => {
    expect(formatWeightChange(0)).toBe('0,0 kg');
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
  it('shows the measurement’s date, its Weight and the change in range', () => {
    expect(
      formatWeightReadout(
        { date: '2026-12-03', kilograms: 72.4 },
        -0.7,
        TODAY,
        DATE_LABELS,
      ),
    ).toEqual({ date: '3 gru', weight: '72,4 kg', change: '-0,7 kg' });
  });

  it('names a measurement from today', () => {
    expect(
      formatWeightReadout(
        { date: TODAY, kilograms: 71.3 },
        0.5,
        TODAY,
        DATE_LABELS,
      ),
    ).toEqual({ date: 'Dziś', weight: '71,3 kg', change: '+0,5 kg' });
  });

  it('shows no change when the range has none', () => {
    expect(
      formatWeightReadout(
        { date: TODAY, kilograms: 71.3 },
        null,
        TODAY,
        DATE_LABELS,
      ).change,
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

  it('keeps the last six weeks in date order with their average', () => {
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
      inDateOrder: [
        { date: '2026-10-27', kilograms: 73 },
        { date: '2026-11-20', kilograms: 72.5 },
        { date: '2026-12-07', kilograms: 72 },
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
