import { Easing, FadeIn, ReduceMotion } from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const CONTENT_ARRIVAL = FadeIn.duration(200)
  .easing(EASE_OUT)
  .reduceMotion(ReduceMotion.Never);
