import { nearestWeightIndexAt } from '../weightChart';

describe('nearestWeightIndexAt', () => {
  const DOT_XS = [10, 50, 200];

  it.each([
    [20, 0],
    [40, 1],
    [150, 2],
  ])('picks the measurement nearest to %s pt', (x, index) => {
    expect(nearestWeightIndexAt(x, DOT_XS)).toBe(index);
  });

  it('picks the first measurement left of it', () => {
    expect(nearestWeightIndexAt(-5, DOT_XS)).toBe(0);
  });

  it('picks the last measurement right of it', () => {
    expect(nearestWeightIndexAt(500, DOT_XS)).toBe(2);
  });
});
