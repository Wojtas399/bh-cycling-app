import { useTranslation } from 'react-i18next';

import SegmentedControl from '@/components/SegmentedControl';
import { useAppTheme } from '@/constants/theme';
import { FITNESS_RANGES, type FitnessRange } from '@/lib/fitness';

export default function FitnessRangeSelector({
  range,
  onRangeChange,
}: {
  range: FitnessRange;
  onRangeChange: (range: FitnessRange) => void;
}) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'fitness.chart.ranges',
  });
  const { spacing } = useAppTheme();

  return (
    <SegmentedControl
      options={FITNESS_RANGES}
      selected={range}
      onSelect={onRangeChange}
      labelOf={option => t(option)}
      segmentStyle={{ alignItems: 'center', paddingVertical: spacing.sm }}
      equalWidths
    />
  );
}
