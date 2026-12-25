import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import {
  DimmedWhileHeld,
  type HeldDayDim,
  HeldDayDot,
  LitWhileHeld,
  dimAroundHeldDay,
  undimAfterHeldDay,
  useHeldDayDim,
} from '@/components/chart/heldDayDim';
import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessRange } from '@/lib/fitness';
import type { Kilograms } from '@/lib/intervalsApi';
import type { LocalDateString } from '@/lib/localDate';
import type { ChartDot } from '@/lib/rangeChart';
import type { WeightMeasurement } from '@/lib/weight';
import {
  type WeightChartGeometry,
  nearestWeightIndexAt,
  weightChartGeometry,
} from '@/lib/weightChart';

interface Size {
  width: number;
  height: number;
}

const CURSOR_WIDTH = 1;

export default function WeightChart({
  measurements,
  average,
  range,
  today,
  onTouchMeasurement,
}: {
  measurements: WeightMeasurement[];
  average: Kilograms | null;
  range: FitnessRange;
  today: LocalDateString;
  onTouchMeasurement: (index: number | null) => void;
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
        <MeasuredWeightChart
          measurements={measurements}
          average={average}
          range={range}
          today={today}
          size={size}
          onTouchMeasurement={onTouchMeasurement}
        />
      )}
    </View>
  );
}

function MeasuredWeightChart({
  measurements,
  average,
  range,
  today,
  size,
  onTouchMeasurement,
}: {
  measurements: WeightMeasurement[];
  average: Kilograms | null;
  range: FitnessRange;
  today: LocalDateString;
  size: Size;
  onTouchMeasurement: (index: number | null) => void;
}) {
  const { colors } = useAppTheme();
  const labels = useFitnessLabels();
  const geometry = useMemo(
    () =>
      weightChartGeometry(measurements, average, range, today, size, labels),
    [measurements, average, range, today, size, labels],
  );
  const { dots } = geometry;
  const dotXs = useMemo(() => dots.map(({ x }) => x), [dots]);

  const cursorX = useSharedValue(0);
  const cursorOpacity = useSharedValue(0);
  const touched = useSharedValue(NOTHING_CROSSED);
  const dim = useHeldDayDim();
  const heldDot = useSharedValue<ChartDot>({ x: 0, y: 0 });

  function moveCursor(x: number) {
    'worklet';
    const index = nearestWeightIndexAt(x, dotXs);

    if (index === null) return;

    const dot = dots[index];

    cursorX.set(dot.x - CURSOR_WIDTH / 2);
    heldDot.set(dot);

    if (crossesToJs(index, touched)) {
      scheduleOnRN(onTouchMeasurement, index);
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
        scheduleOnRN(onTouchMeasurement, null);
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
        <WeightChartPlot
          geometry={geometry}
          size={size}
          dim={dim}
          heldDot={heldDot}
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

function WeightChartPlot({
  geometry,
  size,
  dim,
  heldDot,
}: {
  geometry: WeightChartGeometry;
  size: Size;
  dim: HeldDayDim;
  heldDot: SharedValue<ChartDot>;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });
  const { colors } = useAppTheme();

  return (
    <ChartPlotWithAverage
      geometry={geometry}
      width={size.width}
      height={size.height}
      averageTag={t('averageTag')}
    >
      <DimmedWhileHeld dim={dim}>
        <LineWithDots
          line={geometry.line}
          dots={geometry.dots}
          dotRadius={geometry.dotRadius}
        />
      </DimmedWhileHeld>
      <LitWhileHeld dim={dim}>
        <HeldDayDot
          dot={heldDot}
          radius={geometry.dotRadius}
          color={colors.accent}
        />
      </LitWhileHeld>
    </ChartPlotWithAverage>
  );
}
