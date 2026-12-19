import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import DatedValue from '@/components/DatedValue';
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
      <DatedValue value={weight} date={date} />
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
