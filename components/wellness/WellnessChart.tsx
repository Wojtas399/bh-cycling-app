import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { type SharedValue, useSharedValue } from 'react-native-reanimated';
import { Rect } from 'react-native-svg';

import Box from '@/components/Box';
import Text from '@/components/Text';
import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import {
  DimmedWhileHeld,
  type HeldDayDim,
  HeldDayDot,
  HeldDayPointer,
  HeldDayRect,
  LitWhileHeld,
  useHeldDay,
} from '@/components/chart/heldDayDim';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import type { FitnessRange } from '@/lib/fitness';
import { fitnessDayIndexAt } from '@/lib/fitnessChart';
import type { LocalDateString } from '@/lib/localDate';
import {
  type ChartDot,
  type ChartRect,
  markOnDay,
  rangeDayAt,
} from '@/lib/rangeChart';
import {
  type WellnessBarChartGeometry,
  type WellnessChartGeometry,
  barOnDay,
  wellnessChartGeometry,
} from '@/lib/wellnessChart';
import type { WellnessSection } from '@/lib/wellnessDetails';

const CHART_HEIGHT = 160;
const BAR_RADIUS = 1;

interface Size {
  width: number;
  height: number;
}

interface LitWellnessMarks {
  bar: SharedValue<ChartRect | null>;
  dot: SharedValue<ChartDot | null>;
}

export default function WellnessChart({
  section,
  range,
  today,
  onHoldDay,
  fillsHeight = false,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  onHoldDay: (day: LocalDateString | null) => void;
  fillsHeight?: boolean;
}) {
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
  onHoldDay,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  size: Size;
  onHoldDay: (day: LocalDateString | null) => void;
}) {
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
  const { slotWidth, dayCount, cursorXs } = geometry;
  const bars = geometry.marks === 'bars' ? geometry.bars : [];
  const dots = geometry.marks === 'line' ? geometry.dots : [];
  const lit: LitWellnessMarks = {
    bar: useSharedValue<ChartRect | null>(null),
    dot: useSharedValue<ChartDot | null>(null),
  };

  const heldDay = useHeldDay({
    indexAt(x) {
      'worklet';

      return fitnessDayIndexAt(x, slotWidth, dayCount);
    },
    pointerXAt(index) {
      'worklet';

      return cursorXs[index];
    },
    light(index) {
      'worklet';
      lit.bar.set(barOnDay(bars, index));
      lit.dot.set(markOnDay(dots, index));
    },
    onHold(index) {
      onHoldDay(index === null ? null : rangeDayAt(index, { range, today }));
    },
  });

  return (
    <GestureDetector gesture={heldDay.gesture}>
      <View>
        <WellnessChartPlot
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

function WellnessChartPlot({
  geometry,
  size: { width, height },
  dim,
  lit,
}: {
  geometry: WellnessChartGeometry;
  size: Size;
  dim: HeldDayDim;
  lit: LitWellnessMarks;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const { colors } = useAppTheme();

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
              <HeldDayRect
                rect={lit.bar}
                cornerRadius={BAR_RADIUS}
                color={colors.accent}
              />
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
            <HeldDayDot
              dot={lit.dot}
              radius={geometry.dotRadius}
              color={colors.accent}
            />
          </LitWhileHeld>
        </>
      )}
    </ChartPlotWithAverage>
  );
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
