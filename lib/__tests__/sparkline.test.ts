import { sparklinePaths } from '../sparkline';
import { pointsOfPath } from '@/test-utils/svgPath';

const BOX = { width: 100, height: 48, inset: 4 };
const TOP_INSIDE_THE_INSET = 4;
const BOTTOM_INSIDE_THE_INSET = 44;
const BOTTOM_EDGE = 48;
const HALF_THE_HEIGHT = 24;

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
    const paths = sparklinePaths(
      [
        { at: 0, value: 72 },
        { at: 0.25, value: 74 },
        { at: 1, value: 73 },
      ],
      BOX,
    );
    const [lowest, highest, between] = pointsOfPath(paths?.line ?? '');

    expect([lowest.x, highest.x, between.x]).toEqual([0, 25, 100]);
    expect(highest.y).toBeCloseTo(TOP_INSIDE_THE_INSET);
    expect(lowest.y).toBeCloseTo(BOTTOM_INSIDE_THE_INSET);
    expect(between.y).toBeCloseTo(
      (TOP_INSIDE_THE_INSET + BOTTOM_INSIDE_THE_INSET) / 2,
    );
  });

  it('closes the area along the bottom edge under the line only', () => {
    const paths = sparklinePaths(
      [
        { at: 0.5, value: 72 },
        { at: 0.75, value: 74 },
      ],
      BOX,
    );
    const line = pointsOfPath(paths?.line ?? '');
    const area = pointsOfPath(paths?.area ?? '');

    expect(area.slice(0, line.length)).toEqual(line);
    expect(area.slice(line.length)).toEqual([
      { x: 75, y: BOTTOM_EDGE },
      { x: 50, y: BOTTOM_EDGE },
    ]);
    expect(paths?.area.trim().endsWith('Z')).toBe(true);
  });

  it('draws a flat line through the middle when every value is the same', () => {
    const paths = sparklinePaths(
      [
        { at: 0, value: 72 },
        { at: 1, value: 72 },
      ],
      BOX,
    );

    expect(pointsOfPath(paths?.line ?? '').map(point => point.y)).toEqual([
      HALF_THE_HEIGHT,
      HALF_THE_HEIGHT,
    ]);
  });
});
