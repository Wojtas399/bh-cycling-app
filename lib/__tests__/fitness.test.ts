import {
  FITNESS_HISTORY_DAYS,
  type FitnessDay,
  fitnessHistoryWindow,
  fitnessReadoutDay,
  formatFitnessCard,
  formatFitnessReadout,
  formatForm,
  hasFitnessValues,
  sliceFitnessRange,
  toFitnessDays,
  toFitnessValues,
} from '../fitness';
import type { IntervalsWellnessDay } from '../intervalsApi';
import { addDays, fromLocalDateString, toLocalDateString } from '../localDate';

const TODAY = '2026-11-06';

function localDateDaysFromToday(offset: number): string {
  return toLocalDateString(addDays(fromLocalDateString(TODAY), offset));
}

describe('formatForm', () => {
  it('signs a fresh Form with a plus, as a number, never a percentage', () => {
    expect(formatForm(5)).toBe('+5');
  });

  it('signs a tired Form with a minus', () => {
    expect(formatForm(-12)).toBe('-12');
  });

  it('shows a Form of zero with no sign', () => {
    expect(formatForm(0)).toBe('0');
  });
});

describe('toFitnessValues', () => {
  it('rounds Fitness and Fatigue and takes Form from the rounded values, as intervals.icu does', () => {
    expect(toFitnessValues({ ctl: 40.6, atl: 44.4 })).toEqual({
      fitness: 41,
      fatigue: 44,
      form: -3,
    });
  });

  it.each([
    ['Fitness', { ctl: null, atl: 44.4 }],
    ['Fatigue', { ctl: 40.6, atl: undefined }],
  ])('is null, never 0, without %s', (_name, metrics) => {
    expect(toFitnessValues(metrics)).toBeNull();
  });
});

describe('hasFitnessValues', () => {
  const day = (fitness: number | null, fatigue: number | null): FitnessDay => ({
    date: TODAY,
    fitness,
    fatigue,
    form: null,
    load: null,
  });

  it('is true only with both Fitness and Fatigue', () => {
    expect(hasFitnessValues(day(40, 38))).toBe(true);
    expect(hasFitnessValues(day(40, null))).toBe(false);
    expect(hasFitnessValues(day(null, 38))).toBe(false);
  });
});

describe('fitnessHistoryWindow', () => {
  it('spans the year the chart reads, ending today', () => {
    expect(fitnessHistoryWindow(TODAY)).toEqual({
      oldest: localDateDaysFromToday(1 - FITNESS_HISTORY_DAYS),
      newest: TODAY,
    });
    expect(FITNESS_HISTORY_DAYS).toBe(365);
  });
});

describe('toFitnessDays', () => {
  it('gives a year of days, oldest first, ending today, from a row for every day', () => {
    const rows: IntervalsWellnessDay[] = Array.from(
      { length: 365 },
      (_, index) => ({
        id: localDateDaysFromToday(index - 364),
        ctl: 40,
        atl: 45,
        ctlLoad: 60,
      }),
    );

    const days = toFitnessDays(rows, TODAY);

    expect(days).toHaveLength(365);
    expect(days[0].date).toBe('2025-11-07');
    expect(days[364].date).toBe(TODAY);
    expect(days.map(day => day.date)).toEqual(rows.map(row => row.id));
  });

  it('rounds Fitness, Fatigue and load, and takes Form from the rounded values', () => {
    const days = toFitnessDays(
      [{ id: TODAY, ctl: 42.6, atl: 50.4, ctlLoad: 84.5 }],
      TODAY,
    );

    expect(days[364]).toEqual({
      date: TODAY,
      fitness: 43,
      fatigue: 50,
      form: -7,
      load: 85,
    });
  });

  function dayWithoutValues(date: string) {
    return { date, fitness: null, fatigue: null, form: null, load: null };
  }

  it('gives a day without values, every field null and never 0, for each day with no row', () => {
    const days = toFitnessDays(
      [{ id: localDateDaysFromToday(-1), ctl: 41, atl: 44, ctlLoad: 0 }],
      TODAY,
    );

    expect(days).toHaveLength(365);
    expect(days[0]).toEqual(dayWithoutValues('2025-11-07'));
    expect(days[363]).toEqual({
      date: localDateDaysFromToday(-1),
      fitness: 41,
      fatigue: 44,
      form: -3,
      load: 0,
    });
    expect(days[364]).toEqual(dayWithoutValues(TODAY));
  });

  it('gives a day without values for a row whose metrics are all null', () => {
    const days = toFitnessDays(
      [{ id: TODAY, ctl: null, atl: null, ctlLoad: null }],
      TODAY,
    );

    expect(days[364]).toEqual(dayWithoutValues(TODAY));
  });

  it.each([
    ['Fitness', { ctl: null, atl: 44.4 }],
    ['Fatigue', { ctl: 40.6, atl: undefined }],
  ])('gives a day without values for a row without %s', (_name, metrics) => {
    const days = toFitnessDays([{ id: TODAY, ctlLoad: 90, ...metrics }], TODAY);

    expect(days[364]).toEqual(dayWithoutValues(TODAY));
  });

  it('gives a rest day load 0 when a day with values has no load', () => {
    const days = toFitnessDays(
      [
        { id: localDateDaysFromToday(-1), ctl: 40, atl: 38, ctlLoad: null },
        { id: TODAY, ctl: 39.8, atl: 33.2 },
      ],
      TODAY,
    );

    expect(days[363].load).toBe(0);
    expect(days[364].load).toBe(0);
  });

  it('keeps the real zeros intervals.icu returns before the history builds', () => {
    const days = toFitnessDays(
      [
        { id: localDateDaysFromToday(-2), ctl: 0, atl: 0, ctlLoad: 0 },
        { id: localDateDaysFromToday(-1), ctl: 0.4, atl: 2.6, ctlLoad: 18 },
      ],
      TODAY,
    );

    expect(days[362]).toEqual({
      date: localDateDaysFromToday(-2),
      fitness: 0,
      fatigue: 0,
      form: 0,
      load: 0,
    });
    expect(days[363]).toEqual({
      date: localDateDaysFromToday(-1),
      fitness: 0,
      fatigue: 3,
      form: -3,
      load: 18,
    });
  });

  it('ignores rows outside the year ending today', () => {
    const days = toFitnessDays(
      [
        { id: localDateDaysFromToday(-365), ctl: 50, atl: 50, ctlLoad: 50 },
        { id: localDateDaysFromToday(1), ctl: 60, atl: 70, ctlLoad: 0 },
      ],
      TODAY,
    );

    expect(days).toHaveLength(365);
    expect(days[0].date).toBe(localDateDaysFromToday(-364));
    expect(days[364].date).toBe(TODAY);
    expect(days.every(day => day.fitness === null)).toBe(true);
  });
});

describe('sliceFitnessRange', () => {
  const FULL_YEAR_WITH_VALUES = toFitnessDays(
    Array.from({ length: 365 }, (_, index) => ({
      id: localDateDaysFromToday(index - 364),
      ctl: 40,
      atl: 40,
      ctlLoad: 50,
    })),
    TODAY,
  );

  it.each([
    ['6w', 42, '2026-09-26'],
    ['3m', 91, '2026-08-08'],
    ['1y', 365, '2025-11-07'],
  ] as const)(
    'gives the %s range its last %i days, ending today',
    (range, length, first) => {
      const slice = sliceFitnessRange(FULL_YEAR_WITH_VALUES, range);

      expect(slice).toHaveLength(length);
      expect(slice[0].date).toBe(first);
      expect(slice[length - 1].date).toBe(TODAY);
    },
  );

  it('spans the whole range for a history shorter than it', () => {
    const days = toFitnessDays(
      Array.from({ length: 24 }, (_, index) => ({
        id: localDateDaysFromToday(index - 23),
        ctl: 3,
        atl: 8,
        ctlLoad: 40,
      })),
      TODAY,
    );

    const slice = sliceFitnessRange(days, '3m');

    expect(slice).toHaveLength(91);
    expect(slice[0]).toEqual({
      date: '2026-08-08',
      fitness: null,
      fatigue: null,
      form: null,
      load: null,
    });
    expect(slice.filter(day => day.form !== null)).toHaveLength(24);
  });
});

describe('formatFitnessReadout', () => {
  const LABELS = {
    today: 'Dziś',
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

  const DAY = { fitness: 48, fatigue: 43, form: 5, load: 112 };

  it("says Dziś over today's values", () => {
    expect(
      formatFitnessReadout({ date: TODAY, ...DAY }, TODAY, LABELS),
    ).toEqual({
      date: 'Dziś',
      fitness: '48',
      fatigue: '43',
      form: '+5',
      load: '112',
    });
  });

  it('dates an earlier day of this year by its day and short month', () => {
    expect(
      formatFitnessReadout({ date: '2026-11-03', ...DAY }, TODAY, LABELS).date,
    ).toBe('3 lis');
  });

  it('adds the year to a day from last year', () => {
    expect(
      formatFitnessReadout({ date: '2025-11-07', ...DAY }, TODAY, LABELS).date,
    ).toBe('7 lis 2025');
  });

  it('shows a dash for every field of a day without values', () => {
    expect(
      formatFitnessReadout(
        {
          date: '2026-02-14',
          fitness: null,
          fatigue: null,
          form: null,
          load: null,
        },
        TODAY,
        LABELS,
      ),
    ).toEqual({
      date: '14 lut',
      fitness: '–',
      fatigue: '–',
      form: '–',
      load: '–',
    });
  });

  it.each([
    [-12, '-12'],
    [0, '0'],
  ])('signs a Form of %i as %s', (form, label) => {
    expect(
      formatFitnessReadout({ date: TODAY, ...DAY, form }, TODAY, LABELS).form,
    ).toBe(label);
  });

  it("shows a rest day's load as 0", () => {
    expect(
      formatFitnessReadout({ date: TODAY, ...DAY, load: 0 }, TODAY, LABELS)
        .load,
    ).toBe('0');
  });
});

describe('fitnessReadoutDay', () => {
  const SHOWN_42_DAYS_EACH_FITNESS_ITS_INDEX = Array.from(
    { length: 42 },
    (_, index): FitnessDay => ({
      date: localDateDaysFromToday(index - 41),
      fitness: index,
      fatigue: 40,
      form: index - 40,
      load: 60,
    }),
  );
  const TODAY_DAY = SHOWN_42_DAYS_EACH_FITNESS_ITS_INDEX[41];

  it('shows today while nothing is touched', () => {
    expect(
      fitnessReadoutDay(SHOWN_42_DAYS_EACH_FITNESS_ITS_INDEX, null, TODAY_DAY),
    ).toBe(TODAY_DAY);
  });

  it('shows the day under the cursor', () => {
    expect(
      fitnessReadoutDay(SHOWN_42_DAYS_EACH_FITNESS_ITS_INDEX, 3, TODAY_DAY)
        .date,
    ).toBe('2026-09-29');
  });

  it('falls back to today for a touched day past the range', () => {
    expect(
      fitnessReadoutDay(SHOWN_42_DAYS_EACH_FITNESS_ITS_INDEX, 90, TODAY_DAY),
    ).toBe(TODAY_DAY);
  });
});

describe('formatFitnessCard', () => {
  const LABELS = {
    values: ({ fitness, fatigue, form }: Record<string, string>) =>
      `Fitness ${fitness}, Zmęczenie ${fatigue}, Forma ${form}`,
    noValue: 'Brak danych na dziś',
    garminAttribution: 'Częściowo na podstawie danych z urządzeń Garmin',
    opens: 'Otwiera ekran Fitness i zmęczenie',
  };
  const NO_GARMIN = { usesGarmin: false };
  const GARMIN = { usesGarmin: true };

  it("shows today's values, Form with its sign, and says them before the screen they open", () => {
    expect(
      formatFitnessCard(
        { fitness: 48, fatigue: 43, form: 5 },
        LABELS,
        NO_GARMIN,
      ),
    ).toEqual({
      values: { fitness: '48', fatigue: '43', form: '+5' },
      label:
        'Fitness 48, Zmęczenie 43, Forma +5. Otwiera ekran Fitness i zmęczenie',
      garminAttribution: null,
    });
  });

  it('signs a tired Form with a minus', () => {
    expect(
      formatFitnessCard(
        { fitness: 31, fatigue: 43, form: -12 },
        LABELS,
        NO_GARMIN,
      ).values?.form,
    ).toBe('-12');
  });

  it('shows no values on a day without them, and says so', () => {
    expect(formatFitnessCard(null, LABELS, NO_GARMIN)).toEqual({
      values: null,
      label: 'Brak danych na dziś. Otwiera ekran Fitness i zmęczenie',
      garminAttribution: null,
    });
  });

  it('credits Garmin under the values, and says so, when the athlete uses Garmin', () => {
    expect(
      formatFitnessCard({ fitness: 48, fatigue: 43, form: 5 }, LABELS, GARMIN),
    ).toEqual({
      values: { fitness: '48', fatigue: '43', form: '+5' },
      label:
        'Fitness 48, Zmęczenie 43, Forma +5. Częściowo na podstawie danych z urządzeń Garmin. Otwiera ekran Fitness i zmęczenie',
      garminAttribution: 'Częściowo na podstawie danych z urządzeń Garmin',
    });
  });

  it('credits no Garmin on a day without values', () => {
    expect(formatFitnessCard(null, LABELS, GARMIN)).toEqual({
      values: null,
      label: 'Brak danych na dziś. Otwiera ekran Fitness i zmęczenie',
      garminAttribution: null,
    });
  });
});
