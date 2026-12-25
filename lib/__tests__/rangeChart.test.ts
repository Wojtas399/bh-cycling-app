import { markOnDay } from '../rangeChart';

const DOTS = [
  { dayIndex: 0, x: 5, y: 40 },
  { dayIndex: 3, x: 35, y: 20 },
  { dayIndex: 4, x: 45, y: 30 },
];

describe('markOnDay', () => {
  it('finds the mark on the given day', () => {
    expect(markOnDay(DOTS, 3)).toBe(DOTS[1]);
  });

  it('finds no mark on a day without one', () => {
    expect(markOnDay(DOTS, 2)).toBeNull();
  });
});
