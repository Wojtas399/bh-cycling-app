import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessRange } from '@/lib/fitness';
import type { Kilograms } from '@/lib/intervalsApi';
import type { LocalDateString } from '@/lib/localDate';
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
  const dotXs = useMemo(() => geometry.dots.map(({ x }) => x), [geometry]);

  const cursorX = useSharedValue(0);
  const cursorOpacity = useSharedValue(0);
  const touched = useSharedValue(NOTHING_CROSSED);

  function moveCursor(x: number) {
    'worklet';
    const index = nearestWeightIndexAt(x, dotXs);

    cursorX.set(dotXs[index] - CURSOR_WIDTH / 2);

    if (crossesToJs(index, touched)) {
      scheduleOnRN(onTouchMeasurement, index);
    }
  }

  const pan = chartReadoutGesture({
    show(x) {
      'worklet';
      cursorOpacity.set(1);
      moveCursor(x);
    },
    move(x) {
      'worklet';
      moveCursor(x);
    },
    hide() {
      'worklet';
      cursorOpacity.set(0);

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
        <WeightChartPlot geometry={geometry} size={size} />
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
}: {
  geometry: WeightChartGeometry;
  size: Size;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });

  return (
    <ChartPlotWithAverage
      geometry={geometry}
      width={size.width}
      height={size.height}
      averageTag={t('averageTag')}
    >
      <LineWithDots
        line={geometry.line}
        dots={geometry.dots}
        dotRadius={geometry.dotRadius}
      />
    </ChartPlotWithAverage>
  );
}
