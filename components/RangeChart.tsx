import type { ReactNode } from 'react';

import Box from '@/components/Box';
import LandscapeView, {
  ExpandToLandscapeButton,
} from '@/components/LandscapeView';
import Text from '@/components/Text';
import FitnessRangeSelector from '@/components/fitness/FitnessRangeSelector';
import type { LandscapeViewToggle } from '@/hooks/useLandscapeView';
import type { FitnessRange } from '@/lib/fitness';
import {
  type ChartStatus,
  type ChartWithAccess,
  keepsChartAccess,
  offersLandscapeView,
} from '@/lib/landscapeView';

interface RangeChartProps<
  Chart extends { status: ChartStatus } = { status: ChartStatus },
> {
  chart: Chart;
  range: FitnessRange;
  onRangeChange: (range: FitnessRange) => void;
  landscapeView: LandscapeViewToggle;
}

export function RangeChartToolbar({
  chart,
  range,
  onRangeChange,
  landscapeView,
}: RangeChartProps) {
  return (
    <Box flexDirection="row" alignItems="center" gap="base">
      <Box flex={1}>
        <FitnessRangeSelector range={range} onRangeChange={onRangeChange} />
      </Box>
      {offersLandscapeView(chart) && (
        <ExpandToLandscapeButton onPress={landscapeView.open} />
      )}
    </Box>
  );
}

export function RangeChartLandscapeView<Chart extends { status: ChartStatus }>({
  chart,
  range,
  onRangeChange,
  landscapeView,
  title,
  lapsedMessage,
  children,
}: RangeChartProps<Chart> & {
  title: string;
  lapsedMessage: string;
  children: (chart: ChartWithAccess<Chart>) => ReactNode;
}) {
  return (
    <LandscapeView
      landscapeView={landscapeView}
      title={title}
      controls={
        <FitnessRangeSelector range={range} onRangeChange={onRangeChange} />
      }
    >
      {keepsChartAccess(chart) ? (
        children(chart)
      ) : (
        <Text
          variant="body-l-regular"
          color="textSecondary"
          textAlign="center"
          padding="lg"
        >
          {lapsedMessage}
        </Text>
      )}
    </LandscapeView>
  );
}
