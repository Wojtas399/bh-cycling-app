import {
  Easing,
  FadeIn,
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
