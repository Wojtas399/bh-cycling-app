import type { ReactNode } from 'react';
import Animated, {
  type SharedValue,
  interpolate,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { Circle, G, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { CHART_DIM } from '@/constants/motion';
import { useAppTheme } from '@/constants/theme';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { ChartDot, ChartRect } from '@/lib/rangeChart';

const DIMMED_OPACITY = 0.35;
const UNDIMMED = 0;
const DIMMED = 1;
const POINTER_WIDTH = 1;
const NO_RECT: ChartRect = { x: 0, y: 0, width: 0, height: 0 };

const AnimatedG = Animated.createAnimatedComponent(G);
const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export type HeldDayDim = SharedValue<number>;

type HeldDay = ReturnType<typeof useHeldDay>;

export function useHeldDay({
  indexAt,
  pointerXAt,
  light,
  onHold,
}: {
  indexAt: (x: number) => number | null;
  pointerXAt: (index: number) => number;
  light: (index: number) => void;
  onHold: (index: number | null) => void;
}) {
  const dim = useSharedValue(UNDIMMED);
  const heldIndex = useSharedValue(NOTHING_CROSSED);
  const pointerX = useSharedValue(0);

  function hold(x: number) {
    'worklet';
    const index = indexAt(x);

    if (index === null || !crossesToJs(index, heldIndex)) return;

    pointerX.set(pointerXAt(index));
    light(index);
    scheduleOnRN(onHold, index);
  }

  const gesture = chartReadoutGesture({
    show(x) {
      'worklet';
      dim.set(withTiming(DIMMED, CHART_DIM));
      hold(x);
    },
    move(x) {
      'worklet';
      hold(x);
    },
    hide() {
      'worklet';
      dim.set(withTiming(UNDIMMED, CHART_DIM));

      if (heldIndex.get() !== NOTHING_CROSSED) {
        heldIndex.set(NOTHING_CROSSED);
        scheduleOnRN(onHold, null);
      }
    },
  });

  const pointerStyle = useAnimatedStyle(() => ({
    opacity: heldIndex.get() === NOTHING_CROSSED ? 0 : 1,
    transform: [{ translateX: pointerX.get() - POINTER_WIDTH / 2 }],
  }));

  return { gesture, dim, pointerStyle };
}

export function HeldDayPointer({
  heldDay,
  height,
}: {
  heldDay: HeldDay;
  height: number;
}) {
  const { colors } = useAppTheme();

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: 0,
          top: 0,
          width: POINTER_WIDTH,
          height,
          backgroundColor: colors.gray400,
        },
        heldDay.pointerStyle,
      ]}
    />
  );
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

export function HeldDayRect({
  rect,
  cornerRadius = 0,
  color,
}: {
  rect: SharedValue<ChartRect | null>;
  cornerRadius?: number;
  color: string;
}) {
  const animatedProps = useAnimatedProps(() => {
    const { x, y, width, height } = rect.get() ?? NO_RECT;

    return { x, y, width, height };
  });

  return (
    <AnimatedRect
      rx={cornerRadius}
      fill={color}
      animatedProps={animatedProps}
    />
  );
}

export function HeldDayDot({
  dot,
  radius,
  color,
}: {
  dot: SharedValue<ChartDot | null>;
  radius: number;
  color: string;
}) {
  const animatedProps = useAnimatedProps(() => {
    const held = dot.get();

    return held === null
      ? { cx: 0, cy: 0, r: 0 }
      : { cx: held.x, cy: held.y, r: radius };
  });

  return <AnimatedCircle fill={color} animatedProps={animatedProps} />;
}
