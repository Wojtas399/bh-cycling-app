import { arrivalDirection } from '../calendarArrival';

const SEPTEMBER_2026 = new Date(2026, 8, 1).getTime();
const OCTOBER_2026 = new Date(2026, 9, 1).getTime();

describe('arrivalDirection', () => {
  it('moves forward when the new range starts later', () => {
    expect(arrivalDirection(SEPTEMBER_2026, OCTOBER_2026)).toBe(1);
  });

  it('moves back when the new range starts earlier', () => {
    expect(arrivalDirection(OCTOBER_2026, SEPTEMBER_2026)).toBe(-1);
  });

  it('stays put when the range starts on the same day', () => {
    expect(arrivalDirection(OCTOBER_2026, OCTOBER_2026)).toBe(0);
  });
});
