import {
  activityCompliance,
  complianceBand,
  shownCompliance,
} from '../compliance';
import { intervalsActivity } from '@/test-utils/calendarItems';

describe('activityCompliance', () => {
  it("reads the Activity's Compliance", () => {
    expect(activityCompliance(intervalsActivity({ compliance: 95.4 }))).toBe(
      95.4,
    );
  });

  it('keeps a Compliance of 0, which Intervals.icu did calculate', () => {
    expect(activityCompliance(intervalsActivity({ compliance: 0 }))).toBe(0);
  });

  it.each([
    ['Intervals.icu has not calculated it', null],
    ['the Activity has no field', undefined],
    ['the athlete told Intervals.icu to ignore it', -1],
    ['it is not a finite number', Number.NaN],
    ['it is infinite', Number.POSITIVE_INFINITY],
  ])('gives none when %s', (_, compliance) => {
    expect(activityCompliance(intervalsActivity({ compliance }))).toBeNull();
  });
});

describe('complianceBand', () => {
  it.each([
    [0, 'red'],
    [49.9, 'red'],
    [50, 'orange'],
    [79.9, 'orange'],
    [80, 'green'],
    [100, 'green'],
    [120, 'green'],
    [120.1, 'orange'],
    [150, 'orange'],
    [150.1, 'red'],
    [400, 'red'],
  ])('grades %d%% as %s, in Intervals.icu bands', (value, band) => {
    expect(complianceBand(value)).toBe(band);
  });
});

describe('shownCompliance', () => {
  it('shows the Compliance rounded to a whole percent', () => {
    expect(shownCompliance(95.4)).toEqual({ text: '95%', band: 'green' });
  });

  it.each([
    [79.6, '80%', 'green'],
    [120.4, '120%', 'green'],
    [49.5, '50%', 'orange'],
    [150.4, '150%', 'orange'],
  ])(
    'grades %d%% by the %s it shows, so the colour never disagrees with the bands',
    (value, text, band) => {
      expect(shownCompliance(value)).toEqual({ text, band });
    },
  );
});
