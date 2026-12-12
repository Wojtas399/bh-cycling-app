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
    <Box gap="xs">
      <Text variant="body-s-medium" color="textSecondary">
        {date}
      </Text>
      <Text variant="h1" style={{ fontVariant: ['tabular-nums'] }}>
        {weight}
      </Text>
      {average !== null && (
        <Text variant="body-s-regular" color="textSecondary">
          {t('average')}{' '}
          <Text
            variant="body-s-medium"
            color="textPrimary"
            style={{ fontVariant: ['tabular-nums'] }}
          >
            {average}
          </Text>
        </Text>
      )}
    </Box>
  );
}
