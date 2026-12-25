import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  type SharedValue,
  useAnimatedProps,
  useSharedValue,
} from 'react-native-reanimated';
import { Circle, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import Box from '@/components/Box';
import Text from '@/components/Text';
import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import {
  DimmedWhileHeld,
  type HeldDayDim,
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
import { fitnessDayIndexAt } from '@/lib/fitnessChart';
import type { LocalDateString } from '@/lib/localDate';
import {
  type ChartDayDot,
  type RangeDays,
  rangeDayAt,
  rangeDayIndex,
} from '@/lib/rangeChart';
import {
  type WellnessBar,
  type WellnessBarChartGeometry,
  type WellnessChartGeometry,
  barOnHeldDay,
  dotOnHeldDay,
  wellnessChartGeometry,
} from '@/lib/wellnessChart';
import type { WellnessSection } from '@/lib/wellnessDetails';

const CHART_HEIGHT = 160;
const BAR_RADIUS = 1;
const CURSOR_WIDTH = 1;
const NO_DAY_HELD = -1;
const NO_HELD_BAR = { x: 0, y: 0, width: 0, height: 0 };

const AnimatedRect = Animated.createAnimatedComponent(Rect);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Size {
  width: number;
  height: number;
}

interface HeldDayProps {
  heldDay: LocalDateString | null;
  onHoldDay: (day: LocalDateString | null) => void;
}

interface HeldDayMarks {
  dim: HeldDayDim;
  heldDayIndex: SharedValue<number>;
}

export default function WellnessChart({
  section,
  range,
  today,
  heldDay,
  onHoldDay,
  fillsHeight = false,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  fillsHeight?: boolean;
} & HeldDayProps) {
  const [size, setSize] = useState<Size | null>(null);

  return (
    <View
      style={fillsHeight ? { flex: 1 } : { height: CHART_HEIGHT }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) =>
        setSize(current =>
          current?.width === layout.width && current.height === layout.height
            ? current
            : { width: layout.width, height: layout.height },
        )
      }
    >
      {section.latest === null ? (
        <NoDataInChartsPlace />
      ) : (
        size !== null &&
        size.width > 0 &&
        size.height > 0 && (
          <MeasuredWellnessChart
            section={section}
            range={range}
            today={today}
            size={size}
            heldDay={heldDay}
            onHoldDay={onHoldDay}
          />
        )
      )}
    </View>
  );
}

function NoDataInChartsPlace() {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <Box flex={1} justifyContent="center" alignItems="center">
      <Text variant="body-s-regular" color="textSecondary">
        {t('noData')}
      </Text>
    </Box>
  );
}

function MeasuredWellnessChart({
  section,
  range,
  today,
  size,
  heldDay,
  onHoldDay,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  size: Size;
} & HeldDayProps) {
  const labels = useFitnessLabels();
  const geometry = useMemo(
    () =>
      wellnessChartGeometry(section, {
        range,
        today,
        size,
        labels,
      }),
    [section, range, today, size, labels],
  );
  const dim = useHeldDayDim();
  const heldDayIndex = useSharedValue(NO_DAY_HELD);

  return (
    <HoldableChart
      geometry={geometry}
      days={{ range, today }}
      heldDay={heldDay}
      onHoldDay={onHoldDay}
      dim={dim}
      heldDayIndex={heldDayIndex}
    >
      <WellnessChartPlot
        geometry={geometry}
        size={size}
        dim={dim}
        heldDayIndex={heldDayIndex}
      />
    </HoldableChart>
  );
}

function HoldableChart({
  geometry: { slotWidth, dayCount, cursorXs, plotHeight },
  days,
  heldDay,
  onHoldDay,
  dim,
  heldDayIndex,
  children,
}: {
  geometry: WellnessChartGeometry;
  days: RangeDays;
  children: ReactNode;
} & HeldDayProps &
  HeldDayMarks) {
  const { colors } = useAppTheme();
  const touched = useSharedValue(NOTHING_CROSSED);
  const heldIndex = heldDay === null ? null : rangeDayIndex(heldDay, days);
  const cursorX =
    heldIndex !== null && heldIndex >= 0 && heldIndex < dayCount
      ? cursorXs[heldIndex]
      : null;

  function holdDayAt(index: number) {
    onHoldDay(rangeDayAt(index, days));
  }

  function hold(x: number) {
    'worklet';
    const index = fitnessDayIndexAt(x, slotWidth, dayCount);

    heldDayIndex.set(index);

    if (crossesToJs(index, touched)) {
      scheduleOnRN(holdDayAt, index);
    }
  }

  const pan = chartReadoutGesture({
    show(x) {
      'worklet';
      dimAroundHeldDay(dim);
      hold(x);
    },
    move(x) {
      'worklet';
      hold(x);
    },
    hide() {
      'worklet';
      undimAfterHeldDay(dim);

      if (touched.get() !== NOTHING_CROSSED) {
        touched.set(NOTHING_CROSSED);
        scheduleOnRN(onHoldDay, null);
      }
    },
  });

  return (
    <GestureDetector gesture={pan}>
      <View>
        {children}
        {cursorX !== null && (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: cursorX - CURSOR_WIDTH / 2,
              top: 0,
              width: CURSOR_WIDTH,
              height: plotHeight,
              backgroundColor: colors.gray400,
            }}
          />
        )}
      </View>
    </GestureDetector>
  );
}

function WellnessChartPlot({
  geometry,
  size: { width, height },
  dim,
  heldDayIndex,
}: {
  geometry: WellnessChartGeometry;
  size: Size;
} & HeldDayMarks) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <ChartPlotWithAverage
      geometry={geometry}
      width={width}
      height={height}
      averageTag={t('averageTag')}
      underAverage={
        geometry.marks === 'bars' && (
          <>
            <DimmedWhileHeld dim={dim}>
              <Bars geometry={geometry} />
            </DimmedWhileHeld>
            <LitWhileHeld dim={dim}>
              <HeldDayBar bars={geometry.bars} heldDayIndex={heldDayIndex} />
            </LitWhileHeld>
          </>
        )
      }
    >
      {geometry.marks === 'line' && (
        <>
          <DimmedWhileHeld dim={dim}>
            <LineWithDots
              line={geometry.line}
              dots={geometry.dots}
              dotRadius={geometry.dotRadius}
            />
          </DimmedWhileHeld>
          <LitWhileHeld dim={dim}>
            <HeldDayLineDot
              dots={geometry.dots}
              dotRadius={geometry.dotRadius}
              heldDayIndex={heldDayIndex}
            />
          </LitWhileHeld>
        </>
      )}
    </ChartPlotWithAverage>
  );
}

function HeldDayBar({
  bars,
  heldDayIndex,
}: {
  bars: readonly WellnessBar[];
  heldDayIndex: SharedValue<number>;
}) {
  const { colors } = useAppTheme();
  const animatedProps = useAnimatedProps(() => {
    const { x, y, width, height } =
      barOnHeldDay(bars, heldDayIndex.get()) ?? NO_HELD_BAR;

    return { x, y, width, height };
  });

  return (
    <AnimatedRect
      rx={BAR_RADIUS}
      fill={colors.accent}
      animatedProps={animatedProps}
    />
  );
}

function HeldDayLineDot({
  dots,
  dotRadius,
  heldDayIndex,
}: {
  dots: readonly ChartDayDot[];
  dotRadius: number;
  heldDayIndex: SharedValue<number>;
}) {
  const { colors } = useAppTheme();
  const animatedProps = useAnimatedProps(() => {
    const dot = dotOnHeldDay(dots, heldDayIndex.get());

    return dot === null
      ? { cx: 0, cy: 0, r: 0 }
      : { cx: dot.x, cy: dot.y, r: dotRadius };
  });

  return <AnimatedCircle fill={colors.accent} animatedProps={animatedProps} />;
}

function Bars({ geometry: { bars } }: { geometry: WellnessBarChartGeometry }) {
  const { colors } = useAppTheme();

  return bars.map(({ x, y, width, height }) => (
    <Rect
      key={`${x}`}
      x={x}
      y={y}
      width={width}
      height={height}
      rx={BAR_RADIUS}
      fill={colors.accent}
    />
  ));
}
