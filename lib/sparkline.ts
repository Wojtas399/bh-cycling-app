export interface SparklinePoint {
  at: number;
  value: number;
}

export interface SparklineBox {
  width: number;
  height: number;
  inset: number;
}

export interface SparklinePaths {
  line: string;
  area: string;
}

export function sparklinePaths(
  points: readonly SparklinePoint[],
  { width, height, inset }: SparklineBox,
): SparklinePaths | null {
  if (points.length < 2 || width <= 0) return null;

  const values = points.map(({ value }) => value);
  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const drawnHeight = height - 2 * inset;
  const drawn = points.map(({ at, value }) => ({
    x: at * width,
    y:
      inset +
      (span === 0 ? drawnHeight / 2 : (1 - (value - min) / span) * drawnHeight),
  }));
  const line = drawn
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`)
    .join(' ');
  const firstX = drawn[0].x;
  const lastX = drawn[drawn.length - 1].x;

  return { line, area: `${line} L${lastX},${height} L${firstX},${height} Z` };
}
