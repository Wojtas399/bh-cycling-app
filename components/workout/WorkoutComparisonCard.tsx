import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import ComplianceIndicator from '@/components/ComplianceIndicator';
import Text from '@/components/Text';
import WorkoutDetailsCard from '@/components/workout/WorkoutDetailsCard';
import { useLargeText } from '@/hooks/useLargeText';
import {
  formatMetric,
  formatMetricDifference,
} from '@/lib/formatWorkoutMetric';
import type { ComparisonCardContent } from '@/lib/workoutDetails';

const LABEL_COLUMN_FLEX = 1.3;

export interface WorkoutComparisonCardProps {
  content: ComparisonCardContent;
}

export default function WorkoutComparisonCard({
  content: { rows, compliance },
}: WorkoutComparisonCardProps) {
  const { t } = useTranslation(undefined, {
    keyPrefix: 'workoutDetails.comparison',
  });

  return (
    <WorkoutDetailsCard title={t('title')}>
      {compliance !== null && (
        <Box marginBottom={rows.length > 0 ? 'md' : undefined}>
          <ComplianceIndicator value={compliance} size="details" />
        </Box>
      )}
      {rows.length > 0 && <ComparisonTable rows={rows} />}
    </WorkoutDetailsCard>
  );
}

function ComparisonTable({ rows }: Pick<ComparisonCardContent, 'rows'>) {
  const labelAboveValues = useLargeText();
  const valueCell = labelAboveValues
    ? { width: '33.33%' as const }
    : { flex: 1 };
  const { t } = useTranslation(undefined, {
    keyPrefix: 'workoutDetails.comparison',
  });

  return (
    <>
      <Box flexDirection="row" marginBottom="sm">
        {!labelAboveValues && <Box flex={LABEL_COLUMN_FLEX} />}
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
      {rows.map(row => (
        <Box
          key={row.metric}
          flexDirection="row"
          flexWrap={labelAboveValues ? 'wrap' : 'nowrap'}
          paddingVertical="sm"
          borderTopWidth={1}
          borderColor="borderDefault"
        >
          <Text
            flex={labelAboveValues ? undefined : LABEL_COLUMN_FLEX}
            width={labelAboveValues ? '100%' : undefined}
            variant="body-s-regular"
            color="textSecondary"
          >
            {t(`metrics.${row.metric}`)}
          </Text>
          <Text
            {...valueCell}
            textAlign="right"
            variant="body-s-regular"
            color="textSecondary"
          >
            {formatMetric(row.metric, row.planned)}
          </Text>
          <Text {...valueCell} textAlign="right" variant="body-s-medium">
            {formatMetric(row.metric, row.actual)}
          </Text>
          <Text
            {...valueCell}
            textAlign="right"
            variant="body-s-regular"
            color="textSecondary"
          >
            {formatMetricDifference(row.metric, row.difference)}
          </Text>
        </Box>
      ))}
    </>
  );
}
