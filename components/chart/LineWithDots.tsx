import { Circle, Path } from 'react-native-svg';

import { useAppTheme } from '@/constants/theme';
import type { ChartDot } from '@/lib/rangeChart';

const LINE_WIDTH = 2;

export default function LineWithDots({
  line,
  dots,
  dotRadius,
}: {
  line: string;
  dots: readonly ChartDot[];
  dotRadius: number;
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
