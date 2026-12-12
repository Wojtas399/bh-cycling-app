import { sparklinePaths } from '../sparkline';

const BOX = { width: 100, height: 48, inset: 4 };

describe('sparklinePaths', () => {
  it('draws nothing from fewer than two values', () => {
    expect(sparklinePaths([], BOX)).toBeNull();
    expect(sparklinePaths([72], BOX)).toBeNull();
  });

  it('draws nothing before the width is known', () => {
    expect(sparklinePaths([72, 73], { ...BOX, width: 0 })).toBeNull();
  });

  it('spreads the values across the width, highest at the top and lowest at the bottom inside the inset', () => {
    expect(sparklinePaths([72, 74, 73], BOX)?.line).toBe('M0,44 L50,4 L100,24');
  });

  it('closes the area along the bottom edge under the line', () => {
    expect(sparklinePaths([72, 74], BOX)?.area).toBe(
      'M0,44 L100,4 L100,48 L0,48 Z',
    );
  });

  it('draws a flat line through the middle when every value is the same', () => {
    expect(sparklinePaths([72, 72], BOX)?.line).toBe('M0,24 L100,24');
  });
});
