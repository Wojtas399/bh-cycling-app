import {
  Easing,
  FadeIn,
  Keyframe,
  ReduceMotion,
  type WithSpringConfig,
  type WithTimingConfig,
} from 'react-native-reanimated';

export const EASE_OUT = Easing.bezier(0.23, 1, 0.32, 1);

export const PRESSED_SCALE = 0.97;

export const PRESS_IN: WithTimingConfig = {
  duration: 120,
  easing: EASE_OUT,
  reduceMotion: ReduceMotion.Never,
};

export const PRESS_OUT: WithTimingConfig = {
  duration: 160,
  easing: EASE_OUT,
  reduceMotion: ReduceMotion.Never,
};

export const FOCUS_TRANSITION_MS = 150;

export const CHART_DIM: WithTimingConfig = {
  duration: 150,
  easing: EASE_OUT,
  reduceMotion: ReduceMotion.Never,
};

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

export function bannerEnter(reduceMotion: boolean) {
  return new Keyframe({
    0: { opacity: 0, transform: [{ translateY: reduceMotion ? 0 : -8 }] },
    100: { opacity: 1, transform: [{ translateY: 0 }], easing: EASE_OUT },
  })
    .duration(250)
    .reduceMotion(ReduceMotion.Never);
}

export const BANNER_EXIT = new Keyframe({
  0: { opacity: 1 },
  100: { opacity: 0, easing: EASE_OUT },
})
  .duration(150)
  .reduceMotion(ReduceMotion.Never);
