import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Svg, {
  Circle,
  Line,
  Path,
  Rect,
  Text as SvgText,
} from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';
import { useFitnessLabels } from '@/hooks/fitness/useFitnessLabels';
import type { FitnessRange } from '@/lib/fitness';
import type { LocalDateString } from '@/lib/localDate';
import {
  type WellnessBarChartGeometry,
  type WellnessLineChartGeometry,
  sleepBarChartGeometry,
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

export default function WellnessChart({
  section,
  range,
  today,
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
}) {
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
}: {
  section: WellnessSection;
  range: FitnessRange;
  today: LocalDateString;
  width: number;
}) {
  const labels = useFitnessLabels();
  const geometry = useMemo((): WellnessChartGeometry => {
    const size = { width, height: CHART_HEIGHT };

    return section.key === 'sleep'
      ? {
          marks: 'bars',
          ...sleepBarChartGeometry(
            section.days,
            section.average,
            range,
            today,
            size,
            labels,
          ),
        }
      : {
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
  }, [section, range, today, width, labels]);

  return <WellnessChartPlot geometry={geometry} width={width} />;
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
