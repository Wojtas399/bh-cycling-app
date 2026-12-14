import { type ReactNode, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSharedValue } from 'react-native-reanimated';
import Svg, {
  Circle,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';

import { chartReadoutGesture } from '@/components/chartReadoutGesture';
import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import { NOTHING_CROSSED, crossesToJs } from '@/lib/crossesToJs';
import type { FitnessRange } from '@/lib/fitness';
import { fitnessDayIndexAt } from '@/lib/fitnessChart';
import type { LocalDateString } from '@/lib/localDate';
import {
  type WellnessBarChartGeometry,
  type WellnessLineChartGeometry,
  sleepBarChartGeometry,
  sleepWeekBarChartGeometry,
  wellnessDayAt,
  wellnessDayIndex,
  wellnessLineChartGeometry,
} from '@/lib/wellnessChart';
import type { WellnessSection } from '@/lib/wellnessDetails';

type WellnessChartGeometry =
  | ({ marks: 'bars' } & WellnessBarChartGeometry)
  | ({ marks: 'line' } & WellnessLineChartGeometry);

const CHART_HEIGHT = 160;
const LABEL_SIZE = 10;
const BASELINE_LIFT_CENTRING_LABEL = 4;
const Y_LABEL_GAP_TO_PLOT = 6;
const AVERAGE_DASH = '4 4';
const AVERAGE_TAG_HEIGHT = 14;
const AVERAGE_TAG_GAP_TO_PLOT = 2;
const AVERAGE_TAG_RADIUS = 4;
const BAR_RADIUS = 1;
const LINE_WIDTH = 2;
const CURSOR_WIDTH = 1;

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
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
} & HeldDayProps) {
  const [width, setWidth] = useState<number | null>(null);

  return (
    <View
      style={{ height: CHART_HEIGHT }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={({ nativeEvent: { layout } }) => setWidth(layout.width)}
    >
      {width !== null && width > 0 && (
        <MeasuredWellnessChart
          section={section}
          range={range}
          today={today}
          width={width}
          heldDay={heldDay}
          onHoldDay={onHoldDay}
        />
      )}
    </View>
  );
}

function MeasuredWellnessChart({
  section,
  range,
  today,
  width,
  heldDay,
  onHoldDay,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  width: number;
} & HeldDayProps) {
  const labels = useFitnessLabels();
  const geometry = useMemo((): WellnessChartGeometry => {
    const size = { width, height: CHART_HEIGHT };

    if (section.key !== 'sleep') {
      return {
        marks: 'line',
        ...wellnessLineChartGeometry(
          section.key,
          section.days,
          section.average,
          range,
          today,
          size,
          labels,
        ),
      };
    }

    return {
      marks: 'bars',
      ...(section.weeks === null
        ? sleepBarChartGeometry(
            section.days,
            section.average,
            range,
            today,
            size,
            labels,
          )
        : sleepWeekBarChartGeometry(
            section.weeks,
            section.average,
            range,
            today,
            size,
            labels,
          )),
    };
  }, [section, range, today, width, labels]);

  return (
    <HoldableChart
      geometry={geometry}
      range={range}
      today={today}
      heldDay={heldDay}
      onHoldDay={onHoldDay}
    >
      <WellnessChartPlot geometry={geometry} width={width} />
    </HoldableChart>
  );
}

function HoldableChart({
  geometry: { slotWidth, dayCount, cursorXs, plotHeight },
  range,
  today,
  heldDay,
  onHoldDay,
  children,
}: {
  geometry: WellnessChartGeometry;
  range: FitnessRange;
  today: LocalDateString;
  children: ReactNode;
} & HeldDayProps) {
  const { colors } = useAppTheme();
  const touched = useSharedValue(NOTHING_CROSSED);
  const heldIndex =
    heldDay === null ? null : wellnessDayIndex(heldDay, range, today);
  const cursorX =
    heldIndex !== null && heldIndex >= 0 && heldIndex < dayCount
      ? cursorXs[heldIndex]
      : null;

  function holdDayAt(index: number) {
    onHoldDay(wellnessDayAt(index, range, today));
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
  width,
}: {
  geometry: WellnessChartGeometry;
  width: number;
}) {
  const { colors } = useAppTheme();
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });
  const { plotWidth, averageY, yTicks, xTicks } = geometry;
  const tagX = plotWidth + AVERAGE_TAG_GAP_TO_PLOT;
  const tagWidth = width - tagX;

  return (
    <Svg width={width} height={CHART_HEIGHT}>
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
      {geometry.marks === 'bars' && <Bars geometry={geometry} />}
      {averageY !== null && (
        <Line
          x1={0}
          x2={plotWidth}
          y1={averageY}
          y2={averageY}
          stroke={colors.textSecondary}
          strokeWidth={1}
          strokeDasharray={AVERAGE_DASH}
        />
      )}
      {geometry.marks === 'line' && <LineWithDots geometry={geometry} />}
      {yTicks.map(({ y, label }) =>
        label === null ? null : (
          <ChartLabel
            key={`${y}`}
            x={plotWidth + Y_LABEL_GAP_TO_PLOT}
            y={y + BASELINE_LIFT_CENTRING_LABEL}
            anchor="start"
          >
            {label}
          </ChartLabel>
        ),
      )}
      {averageY !== null && (
        <>
          <Rect
            x={tagX}
            y={averageY - AVERAGE_TAG_HEIGHT / 2}
            width={tagWidth}
            height={AVERAGE_TAG_HEIGHT}
            rx={AVERAGE_TAG_RADIUS}
            fill={colors.textSecondary}
          />
          <SvgText
            x={tagX + tagWidth / 2}
            y={averageY + BASELINE_LIFT_CENTRING_LABEL}
            fill={colors.textInverse}
            fontSize={LABEL_SIZE}
            fontWeight="700"
            textAnchor="middle"
          >
            {t('averageTag')}
          </SvgText>
        </>
      )}
      {xTicks.map(({ x, label }) => (
        <ChartLabel
          key={`${x}`}
          x={x}
          y={CHART_HEIGHT - BASELINE_LIFT_CENTRING_LABEL}
          anchor="middle"
        >
          {label}
        </ChartLabel>
      ))}
    </Svg>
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

function LineWithDots({
  geometry: { line, dots, dotRadius },
}: {
  geometry: WellnessLineChartGeometry;
}) {
  const { colors } = useAppTheme();

  return (
    <>
      <Path
        d={line}
        stroke={colors.accent}
        strokeWidth={LINE_WIDTH}
        fill="none"
      />
      {dots.map(({ x, y }) => (
        <Circle key={`${x}`} cx={x} cy={y} r={dotRadius} fill={colors.accent} />
      ))}
    </>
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
