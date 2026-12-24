import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import ComplianceIndicator from '@/components/ComplianceIndicator';
import Text from '@/components/Text';
import WorkoutDetailsCard from '@/components/workout/WorkoutDetailsCard';
import {
  formatMetric,
  formatMetricDifference,
} from '@/lib/formatWorkoutMetric';
import type { WorkoutComparison } from '@/lib/workoutDetails';

export interface WorkoutComparisonCardProps {
  comparison: WorkoutComparison;
  compliance: number | null;
}

export default function WorkoutComparisonCard({
  comparison,
  compliance,
}: WorkoutComparisonCardProps) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'workoutDetails.comparison',
  });

  if (comparison.rows.length === 0) return null;

  return (
    <WorkoutDetailsCard title={t('title')}>
      {compliance !== null && (
        <Box marginBottom="md">
          <ComplianceIndicator value={compliance} size="details" />
        </Box>
      )}
      <Box flexDirection="row" marginBottom="sm">
        <Box flex={1.3} />
        {[t('planned'), t('actual'), t('difference')].map(header => (
          <Text
            key={header}
            flex={1}
            textAlign="right"
            variant="body-xs-regular"
            color="textSecondary"
          >
            {header}
          </Text>
        ))}
      </Box>
      {comparison.rows.map(row => (
        <Box
          key={row.metric}
          flexDirection="row"
          paddingVertical="sm"
          borderTopWidth={1}
          borderColor="borderDefault"
        >
          <Text flex={1.3} variant="body-s-regular" color="textSecondary">
            {t(`metrics.${row.metric}`)}
          </Text>
          <Text
            flex={1}
            textAlign="right"
            variant="body-s-regular"
            color="textSecondary"
          >
            {formatMetric(row.metric, row.planned)}
          </Text>
          <Text flex={1} textAlign="right" variant="body-s-medium">
            {formatMetric(row.metric, row.actual)}
          </Text>
          <Text
            flex={1}
            textAlign="right"
            variant="body-s-regular"
            color="textSecondary"
          >
            {formatMetricDifference(row.metric, row.difference)}
          </Text>
        </Box>
      ))}
    </WorkoutDetailsCard>
  );
}
