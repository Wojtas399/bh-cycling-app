import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import SkeletonBar from '@/components/SkeletonBar';

export default function WeightChartSkeleton() {
  const { t } = useTranslation(undefined, { keyPrefix: 'weight.chart' });

  return (
    <Box
      flex={1}
      gap="base"
      accessible
      accessibilityLabel={t('loading')}
      accessibilityState={{ busy: true }}
    >
      <Box gap="xs">
        <SkeletonBar width={40} height={14} marginVertical={3} onPage />
        <SkeletonBar width={96} height={24} marginVertical={4} onPage />
      </Box>

      <Box flex={1} backgroundColor="bgTertiary" borderRadius="md" />
    </Box>
  );
}
