export type ArrivalDirection = -1 | 0 | 1;

export function arrivalDirection(
  previousStart: number,
  nextStart: number,
): ArrivalDirection {
  if (nextStart > previousStart) return 1;

  if (nextStart < previousStart) return -1;

  return 0;
}
