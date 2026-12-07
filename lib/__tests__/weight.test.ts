import { formatWeight, latestWeight } from '../weight';

const TODAY = '2026-12-07';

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
