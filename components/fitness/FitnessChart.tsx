import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import ChartGrid from '@/components/chart/ChartGrid';
import ChartTickLabels from '@/components/chart/ChartTickLabels';
import {
  DimmedWhileHeld,
  type HeldDayDim,
  HeldDayDot,
  HeldDayPointer,
  HeldDayRect,
  LitWhileHeld,
  useHeldDay,
} from '@/components/chart/heldDayDim';
import { FITNESS_SERIES_COLORS } from '@/components/fitness/fitnessSeriesColors';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import type { FitnessDay, FitnessRange } from '@/lib/fitness';
import {
  type FitnessChartGeometry,
  type FitnessChartSeries,
  fitnessChartGeometry,
  fitnessDayIndexAt,
  fitnessLoadBarsPath,
  fitnessSlotCentre,
} from '@/lib/fitnessChart';
import { type ChartDot, type ChartRect, markOnDay } from '@/lib/rangeChart';

interface Size {
  width: number;
  height: number;
}

const SERIES_STROKE_WIDTHS: Record<FitnessChartSeries, number> = {
  fitness: 2,
  fatigue: 1.5,
  form: 1.75,
};

const SERIES_DRAWN_BOTTOM_UP = ['fatigue', 'fitness', 'form'] as const;

const DOT_RADIUS = 3.5;

interface LitFitnessMarks {
  loadBar: SharedValue<ChartRect | null>;
  points: Record<FitnessChartSeries, SharedValue<ChartDot | null>>;
}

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
  const lit: LitFitnessMarks = {
    loadBar: useSharedValue<ChartRect | null>(null),
    points: {
      fitness: useSharedValue<ChartDot | null>(null),
      fatigue: useSharedValue<ChartDot | null>(null),
      form: useSharedValue<ChartDot | null>(null),
    },
  };

  const heldDay = useHeldDay({
    indexAt(x) {
      'worklet';

      return fitnessDayIndexAt(x, slotWidth, dayCount);
    },
    pointerXAt(index) {
      'worklet';

      return fitnessSlotCentre(index, slotWidth);
    },
    light(index) {
      'worklet';
      lit.loadBar.set(markOnDay(loadBars, index));
      lit.points.fitness.set(markOnDay(points.fitness, index));
      lit.points.fatigue.set(markOnDay(points.fatigue, index));
      lit.points.form.set(markOnDay(points.form, index));
    },
    onHold: onTouchDay,
  });

  return (
    <GestureDetector gesture={heldDay.gesture}>
      <View style={{ flex: 1 }}>
        <FitnessChartPlot
          geometry={geometry}
          size={size}
          dim={heldDay.dim}
          lit={lit}
        />
        <HeldDayPointer heldDay={heldDay} height={geometry.plotHeight} />
      </View>
    </GestureDetector>
  );
}

function FitnessChartPlot({
  geometry: { plotWidth, top, bottom, dots, xTicks },
  size,
  dim,
  lit,
}: {
  geometry: FitnessChartGeometry;
  size: Size;
  dim: HeldDayDim;
  lit: LitFitnessMarks;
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
        <HeldDayRect rect={lit.loadBar} color={colors.chartLoad} />
        {SERIES_DRAWN_BOTTOM_UP.map(series => (
          <HeldDayDot
            key={series}
            dot={lit.points[series]}
            radius={DOT_RADIUS}
            color={colors[FITNESS_SERIES_COLORS[series]]}
          />
        ))}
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
