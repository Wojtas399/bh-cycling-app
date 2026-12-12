import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import Text from '@/components/Text';
import type { WeightReadoutText } from '@/lib/weight';

export default function WeightReadout({
  readout: { date, weight, average },
}: {
  readout: WeightReadoutText;
}) {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });

  return (
    <Box flexDirection="row" alignItems="flex-end">
      <Box flex={1} gap="xs">
        <Text variant="body-s-medium" color="textSecondary">
          {date}
        </Text>
        <Text variant="h2" style={{ fontVariant: ['tabular-nums'] }}>
          {weight}
        </Text>
      </Box>
      {average !== null && (
        <Box alignItems="flex-end" gap="xs">
          <Text variant="body-xs-regular" color="textSecondary">
            {t('average')}
          </Text>
          <Text variant="h3" style={{ fontVariant: ['tabular-nums'] }}>
            {average}
          </Text>
        </Box>
      )}
    </Box>
  );
}
