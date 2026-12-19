import { Text as SvgText } from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';
import type { ChartTick, ChartXTick } from '@/lib/rangeChart';

export const CHART_LABEL_SIZE = 10;
export const BASELINE_LIFT_CENTRING_LABEL = 4;

const Y_LABEL_GAP_TO_PLOT = 6;

export default function ChartTickLabels({
  plotWidth,
  height,
  yTicks,
  xTicks,
}: {
  plotWidth: number;
  height: number;
  yTicks: readonly ChartTick[];
  xTicks: readonly ChartXTick[];
}) {
  return (
    <>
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
      {xTicks.map(({ x, label }) => (
        <ChartLabel
          key={`${x}`}
          x={x}
          y={height - BASELINE_LIFT_CENTRING_LABEL}
          anchor="middle"
        >
          {label}
        </ChartLabel>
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
      fontSize={CHART_LABEL_SIZE}
      textAnchor={anchor}
    >
      {children}
    </SvgText>
  );
}
