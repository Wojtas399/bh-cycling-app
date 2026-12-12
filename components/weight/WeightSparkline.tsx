import { useState } from 'react';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import Box from '@/components/Box';
import { useAppTheme } from '@/constants/theme';
import { sparklinePaths } from '@/lib/sparkline';
import type { WeightMeasurement } from '@/lib/weight';

const HEIGHT = 48;
const INSET = 4;

export default function WeightSparkline({
  inDateOrder,
}: {
  inDateOrder: WeightMeasurement[];
}) {
  const theme = useAppTheme();
  const [width, setWidth] = useState(0);
  const paths = sparklinePaths(
    inDateOrder.map(({ kilograms }) => kilograms),
    { width, height: HEIGHT, inset: INSET },
  );

  return (
    <Box
      height={HEIGHT}
      onLayout={event => setWidth(event.nativeEvent.layout.width)}
    >
      {paths && (
        <Svg width={width} height={HEIGHT}>
          <Defs>
            <LinearGradient
              id="weightSparklineFill"
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <Stop
                offset="0"
                stopColor={theme.colors.accent}
                stopOpacity={0.3}
              />
              <Stop
                offset="1"
                stopColor={theme.colors.accent}
                stopOpacity={0}
              />
            </LinearGradient>
          </Defs>
          <Path d={paths.area} fill="url(#weightSparklineFill)" />
          <Path
            d={paths.line}
            stroke={theme.colors.accent}
            strokeWidth={2}
            strokeLinejoin="round"
            fill="none"
          />
        </Svg>
      )}
    </Box>
  );
}
