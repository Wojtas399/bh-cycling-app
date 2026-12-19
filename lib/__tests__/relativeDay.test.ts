import { formatRelativeDay } from '../relativeDay';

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

describe('formatRelativeDay', () => {
  it('says today for a day that is today', () => {
    expect(formatRelativeDay('2026-12-07', TODAY, DATE_LABELS)).toBe('Dziś');
  });

  it('says yesterday for the day before, across a month', () => {
    expect(formatRelativeDay('2026-11-30', '2026-12-01', DATE_LABELS)).toBe(
      'Wczoraj',
    );
  });

  it('shows the day and short month for an older day this year', () => {
    expect(formatRelativeDay('2026-12-03', TODAY, DATE_LABELS)).toBe('3 gru');
  });

  it('adds the year for a day from last year', () => {
    expect(formatRelativeDay('2026-12-20', '2027-01-10', DATE_LABELS)).toBe(
      '20 gru 2026',
    );
  });
});
