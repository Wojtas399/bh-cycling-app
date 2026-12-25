import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import ChartGrid from '@/components/chart/ChartGrid';
import ChartTickLabels from '@/components/chart/ChartTickLabels';
import {
  DimmedWhileHeld,
  type HeldDayDim,
  LitWhileHeld,
  dimAroundHeldDay,
  undimAfterHeldDay,
  useHeldDayDim,
} from '@/components/chart/heldDayDim';
import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { FITNESS_SERIES_COLORS } from '@/components/fitness/fitnessSeriesColors';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessDay, FitnessRange } from '@/lib/fitness';
import {
  type FitnessChartGeometry,
  type FitnessChartSeries,
  type FitnessLoadBar,
  fitnessChartGeometry,
  fitnessDayIndexAt,
  fitnessLoadBarsPath,
  fitnessSlotCentre,
} from '@/lib/fitnessChart';
import type { ChartDot } from '@/lib/rangeChart';

interface Size {
  width: number;
  height: number;
}

const SERIES_STROKE_WIDTHS: Record<FitnessChartSeries, number> = {
  fitness: 2,
  fatigue: 1.5,
  form: 1.75,
};

const DOT_RADIUS = 3.5;
const CURSOR_WIDTH = 1;

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface HeldDayMarks {
  loadBar: FitnessLoadBar | null;
  points: Record<FitnessChartSeries, ChartDot | null>;
}

const NOTHING_HELD: HeldDayMarks = {
  loadBar: null,
  points: { fitness: null, fatigue: null, form: null },
};
const NO_LOAD_BAR = { x: 0, y: 0, width: 0, height: 0 };

export default function FitnessChart({
  days,
  range,
  onTouchDay,
}: {
  days: FitnessDay[];
  range: FitnessRange;
  onTouchDay: (index: number | null) => void;
}) {
  const [size, setSize] = useState<Size | null>(null);

  return (
    <View
      style={{ flex: 1 }}
      onLayout={({ nativeEvent: { layout } }) =>
        setSize(current =>
          current?.width === layout.width && current.height === layout.height
            ? current
            : { width: layout.width, height: layout.height },
        )
      }
    >
      {size && size.width > 0 && size.height > 0 && (
        <MeasuredFitnessChart
          days={days}
          range={range}
          size={size}
          onTouchDay={onTouchDay}
        />
      )}
    </View>
  );
}

function MeasuredFitnessChart({
  days,
  range,
  size,
  onTouchDay,
}: {
  days: FitnessDay[];
  range: FitnessRange;
  size: Size;
  onTouchDay: (index: number | null) => void;
}) {
  const { colors } = useAppTheme();
  const labels = useFitnessLabels();
  const geometry = useMemo(
    () => fitnessChartGeometry(days, range, size, labels),
    [days, range, size, labels],
  );
  const {
    slotWidth,
    top: { loadBars },
    points,
  } = geometry;
  const dayCount = days.length;

  const cursorX = useSharedValue(0);
  const cursorOpacity = useSharedValue(0);
  const touched = useSharedValue(NOTHING_CROSSED);
  const dim = useHeldDayDim();
  const held = useSharedValue(NOTHING_HELD);

  function moveCursor(x: number) {
    'worklet';
    const index = fitnessDayIndexAt(x, slotWidth, dayCount);

    cursorX.set(fitnessSlotCentre(index, slotWidth) - CURSOR_WIDTH / 2);

    if (crossesToJs(index, touched)) {
      held.set({
        loadBar: markOnDay(loadBars, index),
        points: {
          fitness: markOnDay(points.fitness, index),
          fatigue: markOnDay(points.fatigue, index),
          form: markOnDay(points.form, index),
        },
      });
      scheduleOnRN(onTouchDay, index);
    }
  }

  const pan = chartReadoutGesture({
    show(x) {
      'worklet';
      cursorOpacity.set(1);
      dimAroundHeldDay(dim);
      moveCursor(x);
    },
    move(x) {
      'worklet';
      moveCursor(x);
    },
    hide() {
      'worklet';
      cursorOpacity.set(0);
      undimAfterHeldDay(dim);

      if (touched.get() !== NOTHING_CROSSED) {
        touched.set(NOTHING_CROSSED);
        scheduleOnRN(onTouchDay, null);
      }
    },
  });

  const cursorStyle = useAnimatedStyle(() => ({
    opacity: cursorOpacity.get(),
    transform: [{ translateX: cursorX.get() }],
  }));

  return (
    <GestureDetector gesture={pan}>
      <View style={{ flex: 1 }}>
        <FitnessChartPlot
          geometry={geometry}
          size={size}
          dim={dim}
          held={held}
        />
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              left: 0,
              top: 0,
              width: CURSOR_WIDTH,
              height: geometry.plotHeight,
              backgroundColor: colors.gray400,
            },
            cursorStyle,
          ]}
        />
      </View>
    </GestureDetector>
  );
}

function FitnessChartPlot({
  geometry: { plotWidth, top, bottom, dots, xTicks },
  size,
  dim,
  held,
}: {
  geometry: FitnessChartGeometry;
  size: Size;
  dim: HeldDayDim;
  held: SharedValue<HeldDayMarks>;
}) {
  const { colors } = useAppTheme();
  const yTicks = [...top.ticks, ...bottom.ticks];

  return (
    <Svg width={size.width} height={size.height}>
      <ChartGrid ticks={yTicks} plotWidth={plotWidth} />
      <Line
        x1={0}
        x2={plotWidth}
        y1={bottom.zeroY}
        y2={bottom.zeroY}
        stroke={colors.gray600}
        strokeWidth={1}
      />
      <DimmedWhileHeld dim={dim}>
        <Path d={fitnessLoadBarsPath(top.loadBars)} fill={colors.chartLoad} />
        <SeriesLine d={top.fatigue} series="fatigue" />
        <SeriesLine d={top.fitness} series="fitness" />
        <SeriesLine d={bottom.form} series="form" />
        {dots.map(({ series, x, y }) => (
          <Circle
            key={series}
            cx={x}
            cy={y}
            r={DOT_RADIUS}
            fill={colors[FITNESS_SERIES_COLORS[series]]}
          />
        ))}
      </DimmedWhileHeld>
      <LitWhileHeld dim={dim}>
        <HeldLoadBar held={held} />
        <HeldSeriesDot held={held} series="fatigue" />
        <HeldSeriesDot held={held} series="fitness" />
        <HeldSeriesDot held={held} series="form" />
      </LitWhileHeld>
      <ChartTickLabels
        plotWidth={plotWidth}
        height={size.height}
        yTicks={yTicks}
        xTicks={xTicks}
      />
    </Svg>
  );
}

function SeriesLine({ d, series }: { d: string; series: FitnessChartSeries }) {
  const { colors } = useAppTheme();

  return (
    <Path
      d={d}
      stroke={colors[FITNESS_SERIES_COLORS[series]]}
      strokeWidth={SERIES_STROKE_WIDTHS[series]}
      fill="none"
    />
  );
}

function HeldLoadBar({ held }: { held: SharedValue<HeldDayMarks> }) {
  const { colors } = useAppTheme();
  const animatedProps = useAnimatedProps(() => {
    const { x, y, width, height } = held.get().loadBar ?? NO_LOAD_BAR;

    return { x, y, width, height };
  });

  return <AnimatedRect fill={colors.chartLoad} animatedProps={animatedProps} />;
}

function HeldSeriesDot({
  held,
  series,
}: {
  held: SharedValue<HeldDayMarks>;
  series: FitnessChartSeries;
}) {
  const { colors } = useAppTheme();
  const animatedProps = useAnimatedProps(() => {
    const point = held.get().points[series];

    return {
      cx: point?.x ?? 0,
      cy: point?.y ?? 0,
      r: point === null ? 0 : DOT_RADIUS,
    };
  });

  return (
    <AnimatedCircle
      fill={colors[FITNESS_SERIES_COLORS[series]]}
      animatedProps={animatedProps}
    />
  );
}

function markOnDay<Mark extends { dayIndex: number }>(
  marks: readonly Mark[],
  dayIndex: number,
): Mark | null {
  'worklet';

  return marks.find(mark => mark.dayIndex === dayIndex) ?? null;
}
