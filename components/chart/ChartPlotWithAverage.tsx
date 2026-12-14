import type { ReactNode } from 'react';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import ChartGrid from '@/components/chart/ChartGrid';
import ChartTickLabels, {
  BASELINE_LIFT_CENTRING_LABEL,
  CHART_LABEL_SIZE,
} from '@/components/chart/ChartTickLabels';
import { useAppTheme } from '@/constants/theme';
import type { ChartTick, ChartXTick } from '@/lib/rangeChart';

const AVERAGE_DASH = '4 4';
const AVERAGE_TAG_HEIGHT = 14;
const AVERAGE_TAG_GAP_TO_PLOT = 2;
const AVERAGE_TAG_RADIUS = 4;

export default function ChartPlotWithAverage({
  geometry: { plotWidth, averageY, yTicks, xTicks },
  width,
  height,
  averageTag,
  underAverage,
  children,
}: {
  geometry: {
    plotWidth: number;
    averageY: number | null;
    yTicks: readonly ChartTick[];
    xTicks: readonly ChartXTick[];
  };
  width: number;
  height: number;
  averageTag: string;
  underAverage?: ReactNode;
  children?: ReactNode;
}) {
  const { colors } = useAppTheme();
  const tagX = plotWidth + AVERAGE_TAG_GAP_TO_PLOT;
  const tagWidth = width - tagX;

  return (
    <Svg width={width} height={height}>
      <ChartGrid ticks={yTicks} plotWidth={plotWidth} />
      {underAverage}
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
      {children}
      <ChartTickLabels
        plotWidth={plotWidth}
        height={height}
        yTicks={yTicks}
        xTicks={xTicks}
      />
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
            fontSize={CHART_LABEL_SIZE}
            fontWeight="700"
            textAnchor="middle"
          >
            {averageTag}
          </SvgText>
        </>
      )}
    </Svg>
  );
}
