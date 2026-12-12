import { sparklinePaths } from '../sparkline';

const BOX = { width: 100, height: 48, inset: 4 };

describe('sparklinePaths', () => {
  it('draws nothing from fewer than two points', () => {
    expect(sparklinePaths([], BOX)).toBeNull();
    expect(sparklinePaths([{ at: 1, value: 72 }], BOX)).toBeNull();
  });

  it('draws nothing before the width is known', () => {
    expect(
      sparklinePaths(
        [
          { at: 0, value: 72 },
          { at: 1, value: 73 },
        ],
        { ...BOX, width: 0 },
      ),
    ).toBeNull();
  });

  it('places each point at its share of the width, highest at the top and lowest at the bottom inside the inset', () => {
    expect(
      sparklinePaths(
        [
          { at: 0, value: 72 },
          { at: 0.25, value: 74 },
          { at: 1, value: 73 },
        ],
        BOX,
      )?.line,
    ).toBe('M0,44 L25,4 L100,24');
  });

  it('closes the area along the bottom edge under the line only', () => {
    expect(
      sparklinePaths(
        [
          { at: 0.5, value: 72 },
          { at: 0.75, value: 74 },
        ],
        BOX,
      )?.area,
    ).toBe('M50,44 L75,4 L75,48 L50,48 Z');
  });

  it('draws a flat line through the middle when every value is the same', () => {
    expect(
      sparklinePaths(
        [
          { at: 0, value: 72 },
          { at: 1, value: 72 },
        ],
        BOX,
      )?.line,
    ).toBe('M0,24 L100,24');
  });
});
