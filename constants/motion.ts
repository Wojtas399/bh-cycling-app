import {
  Easing,
  FadeIn,
  Keyframe,
  ReduceMotion,
  type WithSpringConfig,
} from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const CONTENT_ARRIVAL = FadeIn.duration(200)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.Never);

export const SEGMENT_SPRING: WithSpringConfig = {
  duration: 300,
  dampingRatio: 1,
  reduceMotion: ReduceMotion.System,
};

export function rangeArrival(direction: -1 | 1, reduceMotion: boolean) {
  const offset = reduceMotion ? 0 : direction * 12;

  return new Keyframe({
    0: { opacity: 0, transform: [{ translateX: offset }] },
    100: { opacity: 1, transform: [{ translateX: 0 }], easing: EASE_OUT },
  })
    .duration(180)
    .reduceMotion(ReduceMotion.Never);
}
