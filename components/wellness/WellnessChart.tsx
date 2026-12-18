import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import { Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import Box from '@/components/Box';
import Text from '@/components/Text';
import ChartPlotWithAverage from '@/components/chart/ChartPlotWithAverage';
import LineWithDots from '@/components/chart/LineWithDots';
import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessRange } from '@/lib/fitness';
import { fitnessDayIndexAt } from '@/lib/fitnessChart';
import type { LocalDateString } from '@/lib/localDate';
import { type RangeDays, rangeDayAt, rangeDayIndex } from '@/lib/rangeChart';
import {
  type WellnessBarChartGeometry,
  type WellnessChartGeometry,
  wellnessChartGeometry,
} from '@/lib/wellnessChart';
import type { WellnessSection } from '@/lib/wellnessDetails';

const CHART_HEIGHT = 160;
const BAR_RADIUS = 1;
const CURSOR_WIDTH = 1;

interface Size {
  width: number;
  height: number;
}

interface HeldDayProps {
  heldDay: LocalDateString | null;
  onHoldDay: (day: LocalDateString | null) => void;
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

  return (
    <HoldableChart
      geometry={geometry}
      days={{ range, today }}
      heldDay={heldDay}
      onHoldDay={onHoldDay}
    >
      <WellnessChartPlot geometry={geometry} size={size} />
    </HoldableChart>
  );
}

function HoldableChart({
  geometry: { slotWidth, dayCount, cursorXs, plotHeight },
  days,
  heldDay,
  onHoldDay,
  children,
}: {
  geometry: WellnessChartGeometry;
  days: RangeDays;
  children: ReactNode;
} & HeldDayProps) {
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

    if (crossesToJs(index, touched)) {
      scheduleOnRN(holdDayAt, index);
    }
  }

  const pan = chartReadoutGesture({
    show(x) {
      'worklet';
      hold(x);
    },
    move(x) {
      'worklet';
      hold(x);
    },
    hide() {
      'worklet';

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
}: {
  geometry: WellnessChartGeometry;
  size: Size;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <ChartPlotWithAverage
      geometry={geometry}
      width={width}
      height={height}
      averageTag={t('averageTag')}
      underAverage={geometry.marks === 'bars' && <Bars geometry={geometry} />}
    >
      {geometry.marks === 'line' && (
        <LineWithDots
          line={geometry.line}
          dots={geometry.dots}
          dotRadius={geometry.dotRadius}
        />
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
