import type { ReactNode } from 'react';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Circle, G } from 'react-native-svg';

import type { ChartDot } from '@/lib/rangeChart';

const DIMMED_OPACITY = 0.35;
const FADE = { duration: 150 };
const UNDIMMED = 0;
const DIMMED = 1;

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type HeldDayDim = SharedValue<number>;

export function useHeldDayDim(): HeldDayDim {
  return useSharedValue(UNDIMMED);
}

export function dimAroundHeldDay(dim: HeldDayDim) {
  'worklet';
  dim.set(withTiming(DIMMED, FADE));
}

export function undimAfterHeldDay(dim: HeldDayDim) {
  'worklet';
  dim.set(withTiming(UNDIMMED, FADE));
}

export function DimmedWhileHeld({
  dim,
  children,
}: {
  dim: HeldDayDim;
  children: ReactNode;
}) {
  const animatedProps = useAnimatedProps(() => ({
    opacity: interpolate(dim.get(), [UNDIMMED, DIMMED], [1, DIMMED_OPACITY]),
  }));

  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
}

export function LitWhileHeld({
  dim,
  children,
}: {
  dim: HeldDayDim;
  children: ReactNode;
}) {
  const animatedProps = useAnimatedProps(() => ({
    opacity: dim.get() > UNDIMMED ? 1 : 0,
  }));

  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
}

export function HeldDayDot({
  dot,
  radius,
  color,
}: {
  dot: SharedValue<ChartDot>;
  radius: number;
  color: string;
}) {
  const animatedProps = useAnimatedProps(() => ({
    cx: dot.get().x,
    cy: dot.get().y,
  }));

  return (
    <AnimatedCircle r={radius} fill={color} animatedProps={animatedProps} />
  );
}
