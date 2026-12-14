import { useTranslation } from 'react-i18next';

import Box from '@/components/Box';
import SheenSurface from '@/components/SheenSurface';
import SkeletonBar from '@/components/SkeletonBar';

const SKELETON_CHART_HEIGHT = 160;

export default function WellnessDetailsSkeleton() {
  const { t } = useTranslation(undefined, { keyPrefix: 'wellnessDetails' });

  return (
    <SheenSurface
      padding="base"
      gap="md"
      accessible
      accessibilityLabel={t('loading')}
      accessibilityState={{ busy: true }}
    >
      <Box gap="xs">
        <SkeletonBar width={48} height={18} marginVertical={2} />
        <SkeletonBar width={96} height={24} marginVertical={4} />
        <SkeletonBar width={140} height={14} marginVertical={3} />
      </Box>
      <SkeletonBar width="100%" height={SKELETON_CHART_HEIGHT} />
    </SheenSurface>
  );
}
