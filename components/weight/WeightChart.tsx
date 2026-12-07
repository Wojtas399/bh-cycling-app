import { useMemo, useState } from 'react';
import { View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessRange } from '@/lib/fitness';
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

const LINE_WIDTH = 2;
const LARGEST_DOT_RADIUS = 3.5;
const SMALLEST_DOT_RADIUS = 1.5;
const DOT_SHARE_OF_DAY = 0.8;
const LABEL_SIZE = 10;
const BASELINE_LIFT_CENTRING_LABEL = 4;
const Y_LABEL_GAP_TO_PLOT = 6;
const CURSOR_WIDTH = 1;

export default function WeightChart({
  measurements,
  range,
  today,
  onTouchMeasurement,
}: {
  measurements: WeightMeasurement[];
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
  range,
  today,
  size,
  onTouchMeasurement,
}: {
  measurements: WeightMeasurement[];
  range: FitnessRange;
  today: LocalDateString;
  size: Size;
  onTouchMeasurement: (index: number | null) => void;
}) {
  const { colors } = useAppTheme();
  const labels = useFitnessLabels();
  const geometry = useMemo(
    () => weightChartGeometry(measurements, range, today, size, labels),
    [measurements, range, today, size, labels],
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

  const pan = Gesture.Pan()
    .activeOffsetX([-6, 6])
    .failOffsetY([-10, 10])
    .onStart(event => {
      cursorOpacity.set(1);
      moveCursor(event.x);
    })
    .onUpdate(event => {
      moveCursor(event.x);
    })
    .onFinalize(() => {
      cursorOpacity.set(0);

      if (touched.get() !== NOTHING_CROSSED) {
        touched.set(NOTHING_CROSSED);
        scheduleOnRN(onTouchMeasurement, null);
      }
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
  geometry: { plotWidth, slotWidth, line, dots, yTicks, xTicks },
  size,
}: {
  geometry: WeightChartGeometry;
  size: Size;
}) {
  const { colors } = useAppTheme();
  const dotRadius = Math.min(
    LARGEST_DOT_RADIUS,
    Math.max(SMALLEST_DOT_RADIUS, slotWidth * DOT_SHARE_OF_DAY),
  );

  return (
    <Svg width={size.width} height={size.height}>
      {yTicks.map(({ y }) => (
        <Line
          key={`${y}`}
          x1={0}
          x2={plotWidth}
          y1={y}
          y2={y}
          stroke={colors.borderDefault}
          strokeWidth={1}
        />
      ))}
      <Path
        d={line}
        stroke={colors.accent}
        strokeWidth={LINE_WIDTH}
        fill="none"
      />
      {dots.map(({ x, y }) => (
        <Circle key={`${x}`} cx={x} cy={y} r={dotRadius} fill={colors.accent} />
      ))}
      {yTicks.map(({ y, label }) => (
        <ChartLabel
          key={`${y}`}
          x={plotWidth + Y_LABEL_GAP_TO_PLOT}
          y={y + BASELINE_LIFT_CENTRING_LABEL}
          anchor="start"
        >
          {label}
        </ChartLabel>
      ))}
      {xTicks.map(({ x, label }) => (
        <ChartLabel
          key={`${x}`}
          x={x}
          y={size.height - BASELINE_LIFT_CENTRING_LABEL}
          anchor="middle"
        >
          {label}
        </ChartLabel>
      ))}
    </Svg>
  );
}

function ChartLabel({
  x,
  y,
  anchor,
  children,
}: {
  x: number;
  y: number;
  anchor: 'start' | 'middle';
  children: string;
}) {
  const { colors } = useAppTheme();

  return (
    <SvgText
      x={x}
      y={y}
      fill={colors.textTertiary}
      fontSize={LABEL_SIZE}
      textAnchor={anchor}
    >
      {children}
    </SvgText>
  );
}
