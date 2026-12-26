import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';

import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import {
  DimmedWhileHeld,
  type HeldDayDim,
  HeldDayDot,
  HeldDayPointer,
  LitWhileHeld,
  useHeldDay,
} from '@/components/chart/heldDayDim';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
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
  const labels = useFitnessLabels();
  const geometry = useMemo(
    () =>
      weightChartGeometry(measurements, average, range, today, size, labels),
    [measurements, average, range, today, size, labels],
  );
  const { dots } = geometry;
  const dotXs = useMemo(() => dots.map(({ x }) => x), [dots]);

  const litDot = useSharedValue<ChartDot | null>(null);

  const heldDay = useHeldDay({
    indexAt(x) {
      'worklet';

      return nearestWeightIndexAt(x, dotXs);
    },
    pointerXAt(index) {
      'worklet';

      return dots[index].x;
    },
    light(index) {
      'worklet';
      litDot.set(dots[index]);
    },
    onHold: onTouchMeasurement,
  });

  return (
    <GestureDetector gesture={heldDay.gesture}>
      <View style={{ flex: 1 }}>
        <WeightChartPlot
          geometry={geometry}
          size={size}
          dim={heldDay.dim}
          litDot={litDot}
        />
        <HeldDayPointer heldDay={heldDay} height={geometry.plotHeight} />
      </View>
    </GestureDetector>
  );
}

function WeightChartPlot({
  geometry,
  size,
  dim,
  litDot,
}: {
  geometry: WeightChartGeometry;
  size: Size;
  dim: HeldDayDim;
  litDot: SharedValue<ChartDot | null>;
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
          dot={litDot}
          radius={geometry.dotRadius}
          color={colors.accent}
        />
      </LitWhileHeld>
    </ChartPlotWithAverage>
  );
}
