import { Line } from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';

export default function ChartGrid({
  ticks,
  plotWidth,
}: {
  ticks: readonly { y: number }[];
  plotWidth: number;
}) {
  const { colors } = useAppTheme();

  return ticks.map(({ y }) => (
    <Line
      key={`${y}`}
      x1={0}
      x2={plotWidth}
      y1={y}
      y2={y}
      stroke={colors.borderDefault}
      strokeWidth={1}
    />
  ));
}
