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
  values: readonly number[],
  { width, height, inset }: SparklineBox,
): SparklinePaths | null {
  if (values.length < 2 || width <= 0) return null;

  const min = Math.min(...values);
  const span = Math.max(...values) - min;
  const drawnHeight = height - 2 * inset;
  const points = values.map((value, index) => ({
    x: (index / (values.length - 1)) * width,
    y:
      inset +
      (span === 0 ? drawnHeight / 2 : (1 - (value - min) / span) * drawnHeight),
  }));
  const line = points
    .map(({ x, y }, index) => `${index === 0 ? 'M' : 'L'}${x},${y}`)
    .join(' ');

  return { line, area: `${line} L${width},${height} L0,${height} Z` };
}
