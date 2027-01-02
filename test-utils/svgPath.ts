export interface PathPoint {
  x: number;
  y: number;
}

export function separateRunsOfPoints(d: string): PathPoint[][] {
  const result: PathPoint[][] = [];

  for (const [, command, args] of d.matchAll(/([MLZ])([^MLZ]*)/g)) {
    if (command === 'Z') continue;

    const [x, y] = args
      .trim()
      .split(/[\s,]+/)
      .map(Number);

    if (command === 'M') result.push([]);

    result[result.length - 1].push({ x, y });
  }

  return result;
}

export function pointsOfPath(d: string): PathPoint[] {
  return separateRunsOfPoints(d).flat();
}
