export function nearestWeightIndexAt(
  x: number,
  dotXs: readonly number[],
): number {
  'worklet';

  let nearest = 0;

  for (let index = 1; index < dotXs.length; index++) {
    if (Math.abs(dotXs[index] - x) < Math.abs(dotXs[nearest] - x)) {
      nearest = index;
    }
  }

  return nearest;
}
